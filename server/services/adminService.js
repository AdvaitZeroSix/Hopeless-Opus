import { topLeaderboardTeams } from "./leaderboardService.js";
import crypto from "node:crypto";
import { gameSummaries } from "./adminAnalytics.js";
import User from "../models/user.js";
import Flag from "../models/moderationFlag.js";
import Audit from "../models/adminAudit.js";
import GameControl from "../models/gameControl.js";
import MinigameSession from "../models/minigameSession.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import AppError from "../utils/AppError.js";
import { STORY, STORY_BY_ID, STORY_PHASE, PHASES, loadControl, isMinigame, phaseEndingIds, isPhaseEnding } from "./storyContent.js";
import { phaseFinished, phaseSettings, phaseStatus, phaseRevisionFilter } from "./phaseAccess.js";

export const TEAM_FIELDS = "teamId teamLeader player2 currentStoryId blacklist mustChangePassword phaseAccess phaseAccessRevision phaseCompletion";
const targets = ["team", "teamLeader", "player2"];
const PHASE1_NODE_IDS = [...STORY_PHASE.entries()].filter(([, phase]) => phase === 1).map(([id]) => id);
const PHASE2_NODE_IDS = [...STORY_PHASE.entries()].filter(([, phase]) => phase === 2).map(([id]) => id);
const PHASE3_NODE_IDS = [...STORY_PHASE.entries()].filter(([, phase]) => phase === 3).map(([id]) => id);

// Opening Phase 3 sends the top PHASE3_QUALIFIERS Phase 2 finishers to the
// main Phase 3 story and every other Phase 2 team down the losing branch.
const PHASE3_QUALIFIERS = 30;
const PHASE3_LOSING_START = "3_L1";
// ponytail: fixed wildcard admits for Phase 3, regardless of rank/progress. Move to a config/DB flag if this list needs to change without a deploy.
const PHASE3_WILDCARD_TEAM_IDS = ["TECHTEAM10517", "TECHTEAM11385"];
const reachableFrom = (start) => {
  const seen = new Set(STORY_BY_ID.has(start) ? [start] : []);
  for (const id of seen) STORY_BY_ID.get(id)?.nextID.forEach((next) => seen.add(next));
  return seen;
};
const PHASE3_MAIN_NODES = reachableFrom(PHASES[2].startNode);
const PHASE3_MAIN_NODE_IDS = PHASE3_NODE_IDS.filter((id) => PHASE3_MAIN_NODES.has(id));

async function teamById(id) {
  const team = await User.findOne({ _id: id, role: "user" });
  if (!team) throw new AppError(404, "Player team not found");
  return team;
}

function assertMember(team, target) {
  if (!targets.includes(target) || (target !== "team" && !team[target]?.email)) throw new AppError(400, "That member is not registered on this team");
}

function assertTeamConfirmation(team, confirmation) {
  if (confirmation !== team.teamId) throw new AppError(400, "Type the exact Team ID to confirm this action");
}

// Record intent before a mutation. A process interruption leaves a visible
// pending entry rather than an unlogged change. Never store passwords/tokens.
async function audited(actor, action, target, reason, before, mutate) {
  const log = await Audit.create({ actor: actor._id, actorName: actor.name, actorEmail: actor.email, action, target, reason, before });
  let result;
  try {
    result = await mutate();
  } catch (error) {
    await Audit.updateOne({ _id: log._id }, { $set: { status: "failed" } });
    throw error;
  }
  await Audit.updateOne({ _id: log._id }, { $set: { status: result.status || "completed", after: result.audit } });
  return result.value;
}

export async function listTeams({ search, status, page, limit }) {
  const filter = { role: "user" };
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = ["teamId", ...["teamLeader", "player2"].flatMap((member) => ["name", "email", "delegateId", "phone", "registrationNumber", "institute"].map((field) => `${member}.${field}`))].map((key) => ({ [key]: pattern }));
  }
  if (status === "blacklisted") filter.$and = [{ $or: targets.map((target) => ({ [`blacklist.${target}.active`]: true })) }];
  if (status === "flagged") filter._id = { $in: await Flag.distinct("user", { status: "open" }) };
  const [teams, total] = await Promise.all([
    User.find(filter).select(TEAM_FIELDS).sort({ teamId: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const openFlags = await Flag.aggregate([{ $match: { user: { $in: teams.map((team) => team._id) }, status: "open" } }, { $group: { _id: "$user", count: { $sum: 1 } } }]);
  const counts = new Map(openFlags.map((flag) => [String(flag._id), flag.count]));
  return { teams: teams.map((team) => ({ ...team, openFlags: counts.get(String(team._id)) || 0 })), total, page, limit };
}

export async function teamDetail(id) {
  const team = await User.findOne({ _id: id, role: "user" }).select(TEAM_FIELDS).lean();
  if (!team) throw new AppError(404, "Player team not found");
  const [flags, sessions] = await Promise.all([Flag.find({ user: id }).sort({ createdAt: -1 }).limit(100).lean(), MinigameSession.find({ user: id }).select("minigameId startedAt completed completedAt score").lean()]);
  return { team, flags, sessions };
}

export async function resetTeamPassword(actor, id, body) {
  const team = await teamById(id);
  assertTeamConfirmation(team, body.confirmedTeamId);
  return audited(actor, "password.reset", team.teamId, body.reason, { password: "redacted" }, async () => {
    const password = crypto.randomBytes(18).toString("base64url");
    const updated = await User.updateOne({ _id: team._id, role: "user", password: team.password }, { $set: { password: await hashPassword(password), sessionId: "", resetPasswordToken: null, resetPasswordExpires: null, mustChangePassword: true } });
    if (!updated.matchedCount) throw new AppError(409, "The team or password changed. Refresh before trying again.");
    return {
      value: { message: "Shared password reset. Copy the new password and send it to both team members; existing sessions have ended.", passwordChanged: true, temporaryPassword: password },
      audit: { password: "redacted", sessionsRevoked: true, mustChangePassword: true },
    };
  });
}

export async function setTeamPassword(actor, id, body) {
  const team = await teamById(id);
  assertTeamConfirmation(team, body.confirmedTeamId);
  if (!team.mustChangePassword || !await comparePassword(body.currentPassword, team.password)) throw new AppError(409, "This reset password has changed. Close this dialog and confirm a new reset before editing.");
  return audited(actor, "password.set", team.teamId, body.reason, { password: "redacted" }, async () => {
    const updated = await User.updateOne({ _id: id, role: "user", password: team.password, mustChangePassword: true }, { $set: { password: await hashPassword(body.newPassword), sessionId: "", resetPasswordToken: null, resetPasswordExpires: null, mustChangePassword: true } });
    if (!updated.matchedCount) throw new AppError(409, "The team or password changed. Confirm a new reset before editing.");
    return { value: { message: "Edited shared password saved. Copy it and send it to both members; existing sessions have ended.", passwordChanged: true }, audit: { password: "redacted", sessionsRevoked: true, mustChangePassword: true } };
  });
}

export async function deleteTeam(actor, id, body) {
  const team = await teamById(id);
  assertTeamConfirmation(team, body.confirmedTeamId);
  return audited(actor, "team.delete", team.teamId, body.reason, { teamId: team.teamId, currentStoryId: team.currentStoryId }, async () => {
    const removed = await User.deleteOne({ _id: id, role: "user" });
    if (!removed.deletedCount) throw new AppError(409, "This team was already deleted. Refresh the overview.");
    // Removing the account revokes access immediately. Audit history is retained.
    const cleanup = await Promise.allSettled([Flag.deleteMany({ user: id }), MinigameSession.deleteMany({ user: id })]);
    const warning = cleanup.some((result) => result.status === "rejected");
    return { status: warning ? "failed" : "completed", value: { message: warning ? "Team deleted and access revoked. Related-record cleanup failed; an operator must review the audit entry." : "Team, both player registrations and related flags/game sessions deleted.", warning }, audit: { deleted: true, userId: String(id), relatedRecordsRemoved: !warning } };
  });
}

export async function changeTeamStory(actor, id, body) {
  const team = await teamById(id);
  assertTeamConfirmation(team, body.confirmedTeamId);
  if (!STORY_BY_ID.has(body.storyId)) throw new AppError(400, "Choose an existing story node");
  if (team.currentStoryId !== body.expectedStoryId) throw new AppError(409, "The team's checkpoint changed. Refresh and review it before applying a new node.");
  if (body.storyId === team.currentStoryId) throw new AppError(400, "Choose a different story node");
  return audited(actor, "story.move", team.teamId, body.reason, { currentStoryId: team.currentStoryId }, async () => {
    const updated = await User.updateOne({ _id: id, role: "user", currentStoryId: body.expectedStoryId, sessionId: team.sessionId }, { $set: { currentStoryId: body.storyId, sessionId: "" } }, { runValidators: true });
    if (!updated.matchedCount) throw new AppError(409, "Team progress or session changed. Refresh before moving the team.");
    return { value: { message: `Team moved to ${body.storyId}. Both members must sign in again; points and inventory were preserved.` }, audit: { currentStoryId: body.storyId, sessionsRevoked: true } };
  });
}

export async function nodeCatalog() {
  return { nodes: STORY.map((node) => ({ storyId: node.storyID, label: node.text?.[0] || node.storyID })), control: await loadControl() };
}

const completedPhaseFilter = (phase) => ({ $or: [{ [`phaseCompletion.${phase - 1}`]: { $ne: null } }, { currentStoryId: { $in: phaseEndingIds(phase - 1) } }] });

// Phase 3 cohort: the top 30 among teams that finished Phase 2 (waiting at a
// Phase 2 ending, or already on the main Phase 3 story). Finishing is applied
// before the cut, so unfinished leaders don't take slots; admitted teams keep
// theirs, so reopening Phase 3 doesn't admit a further 30. Teams on the losing
// branch never hold a slot.
async function phase3Candidates() {
  return (await topLeaderboardTeams({ currentStoryId: { $in: [...phaseEndingIds(2), ...PHASE3_MAIN_NODE_IDS] } }, PHASE3_QUALIFIERS))
    .map((team, index) => ({ ...team, rank: index + 1, ready: isPhaseEnding(team.currentStoryId, 2),
      state: STORY_PHASE.get(team.currentStoryId) === 3 ? "already_in_phase_3" : "ready" }));
}

// Every team still anywhere in Phase 2 that isn't a qualifier goes down the losing branch.
const losingCohort = (qualifierIds) => ({ role: "user", currentStoryId: { $in: PHASE2_NODE_IDS }, _id: { $nin: qualifierIds } });

export async function phaseOverview() {
  const [control, teams, leaders] = await Promise.all([loadControl(), User.find({ role: "user" }).select("currentStoryId phaseAccess phaseCompletion").lean(), phase3Candidates()]);
  const ready = leaders.filter((team) => team.ready);
  const losing = await User.countDocuments(losingCohort(ready.map((team) => team._id)));
  return { revision: control.revision, paused: control.paused, testingAllPhasesOpen: control.testingAllPhasesOpen === true, phase3Shift: { ready: ready.length, losing }, phases: phaseSettings(control).map((phase) => ({ ...phase, eligible: phase.phase === 1 ? teams.length : teams.filter((team) => phaseFinished(team, phase.phase - 1)).length, waiting: phase.phase === 1 ? 0 : phase.phase === 2 ? teams.filter((team) => STORY_PHASE.get(team.currentStoryId) === 1).length : teams.filter((team) => isPhaseEnding(team.currentStoryId, phase.phase - 1)).length, teamsHere: teams.filter((team) => STORY_PHASE.get(team.currentStoryId) === phase.phase).length, inProgress: teams.filter((team) => STORY_PHASE.get(team.currentStoryId) === phase.phase && !isPhaseEnding(team.currentStoryId, phase.phase)).length, atEnding: teams.filter((team) => STORY_PHASE.get(team.currentStoryId) === phase.phase && isPhaseEnding(team.currentStoryId, phase.phase)).length, finished: teams.filter((team) => phaseFinished(team, phase.phase)).length, selected: control.testingAllPhasesOpen === true || phase.phase === 1 ? teams.length : teams.filter((team) => team.phaseAccess?.[phase.phase]).length })) };
}

export async function phaseTeams({ phase, search, filter, page, limit }) {
  const control = await loadControl();
  const query = { role: "user" };
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = ["teamId", "teamLeader.name", "player2.name", "teamLeader.delegateId", "player2.delegateId"].map((key) => ({ [key]: pattern }));
  }
  if (filter === "selected" && control.testingAllPhasesOpen !== true) query[`phaseAccess.${phase}`] = true;
  if (filter === "ready") query.$and = [completedPhaseFilter(phase)];
  const [teams, total] = await Promise.all([User.find(query).select(TEAM_FIELDS).sort({ teamId: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(), User.countDocuments(query)]);
  return { teams: teams.map((team) => ({ ...team, phaseAccessRevision: team.phaseAccessRevision || 0, access: phaseStatus(team, control, phase) })), total, page, limit };
}

// Moves one batch of teams concurrently and audits it. Shared by the
// Phase 1->2 (paged) and Phase 2->3 (single, pre-fetched) cohort shifts.
async function moveTeamsBatch(actor, body, auditTarget, destinationNode, teams, { fieldsFor, matchFor, entryFor, skipReason }) {
  return audited(actor, "phase.shift-batch", auditTarget, body.reason,
    { teams: teams.map((team) => ({ id: String(team._id), teamId: team.teamId, currentStoryId: team.currentStoryId })) }, async () => {
      const results = await Promise.all(teams.map(async (team) => {
        const updated = await User.updateOne(matchFor(team), { $set: fieldsFor(team), $inc: { phaseAccessRevision: 1 } });
        return { entry: entryFor(team), matched: Boolean(updated.matchedCount) };
      }));
      const moved = results.filter((result) => result.matched).map((result) => result.entry);
      const unchanged = results.filter((result) => !result.matched).map((result) => ({ ...result.entry, reason: skipReason }));
      return { value: { moved, unchanged }, audit: { changed: moved, skipped: unchanged, destination: destinationNode } };
    });
}

// The cohort is computed on the server; clients cannot supply team IDs or nodes.
// Opening a phase closes the other two (only one phase is ever open at a
// time) and, for Phase 2/3, shifts the qualifying cohort into it.
async function shiftIntoPhase2(actor, body, control) {
  const destination = PHASES[1];
  const startedAt = new Date();
  const lastTeam = await User.findOne({ role: "user" }).select("_id").sort({ _id: -1 }).lean();
  // Every team still anywhere in Phase 1, not just those at its ending.
  const cohort = { role: "user", currentStoryId: { $in: PHASE1_NODE_IDS }, _id: { $lte: lastTeam?._id || null } };
  const total = await User.countDocuments(cohort);
  return audited(actor, "phase.release", "global/phase-2", body.reason,
    { from: 1, to: 2, qualifyingTeams: total, open: phaseSettings(control)[1].open }, async () => {
      if (!await GameControl.exists({ _id: "global" })) {
        try { await GameControl.create({ _id: "global" }); } catch (error) { if (error.code !== 11000) throw error; }
      }
      // Opening and claiming this shift use the same revision as event controls.
      const opened = await GameControl.findOneAndUpdate({ _id: "global", revision: body.revision, paused: false },
        { $set: { "phases.1.open": false, "phases.2.open": true, "phases.3.open": false }, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true });
      if (!opened) throw new AppError(409, "Event settings changed. Refresh and review them.");
      let cursor, changed = 0, skipped = 0, interrupted = false, batch = 0;
      // Bounded batches avoid a team-count cap and oversized audit documents.
      while (true) {
        const current = await loadControl();
        if (current.revision !== opened.revision || current.paused) { interrupted = true; break; }
        const teams = await User.find({ ...cohort, ...(cursor ? { _id: { $gt: cursor, $lte: lastTeam._id } } : {}) })
          .select("teamId currentStoryId phaseAccessRevision phaseCompletion").sort({ _id: 1 }).limit(200).lean();
        if (!teams.length) break;
        cursor = teams.at(-1)._id;
        const { moved, unchanged } = await moveTeamsBatch(actor, body, `phase-1-to-2/batch-${++batch}`, destination.startNode, teams, {
          fieldsFor: (team) => {
            const fields = { "phaseAccess.2": true, currentStoryId: destination.startNode };
            if (!team.phaseCompletion?.[1]) fields["phaseCompletion.1"] = startedAt;
            return fields;
          },
          matchFor: (team) => ({ _id: team._id, role: "user", currentStoryId: team.currentStoryId, ...phaseRevisionFilter(team) }),
          entryFor: (team) => ({ id: String(team._id), teamId: team.teamId }),
          skipReason: "Team progress or selection changed",
        });
        changed += moved.length; skipped += unchanged.length;
      }
      const message = `Phase 2 opened.${changed ? ` ${changed} team${changed === 1 ? "" : "s"} moved from Phase 1.` : ""}${skipped ? ` ${skipped} changed teams skipped; review the audit log.` : ""}${interrupted ? " Shift stopped because event settings changed. Review the audit log before retrying." : ""}`;
      return { status: interrupted ? "failed" : "completed", value: { message, changed, skipped, interrupted },
        audit: { from: 1, to: 2, destination: destination.startNode, changed, skipped, interrupted, batches: batch, revision: opened.revision } };
    });
}

// Pages through the losing cohort after the qualifiers have moved, so a
// qualifier that was skipped for a concurrent change stays put for review
// instead of being sent down the losing branch.
async function moveLosingCohort(actor, body, opened, qualifierIds) {
  let cursor, changed = 0, skipped = 0, interrupted = false, batch = 0;
  while (true) {
    const current = await loadControl();
    if (current.revision !== opened.revision || current.paused) { interrupted = true; break; }
    const cohort = losingCohort(qualifierIds);
    if (cursor) cohort._id.$gt = cursor;
    const teams = await User.find(cohort).select("teamId currentStoryId phaseAccessRevision").sort({ _id: 1 }).limit(200).lean();
    if (!teams.length) break;
    cursor = teams.at(-1)._id;
    const { moved, unchanged } = await moveTeamsBatch(actor, body, `phase-2-to-3-losing/batch-${++batch}`, PHASE3_LOSING_START, teams, {
      fieldsFor: () => ({ "phaseAccess.3": true, currentStoryId: PHASE3_LOSING_START }),
      matchFor: (team) => ({ _id: team._id, role: "user", currentStoryId: team.currentStoryId, ...phaseRevisionFilter(team) }),
      entryFor: (team) => ({ id: String(team._id), teamId: team.teamId }),
      skipReason: "Team progress or selection changed",
    });
    changed += moved.length; skipped += unchanged.length;
  }
  return { changed, skipped, interrupted, batches: batch };
}

async function shiftIntoPhase3(actor, body, control) {
  const destination = PHASES[2];
  if (!destination.contentAvailable || !destination.startNode) throw new AppError(400, "Phase 3 story content is unavailable.");
  if (STORY_PHASE.get(PHASE3_LOSING_START) !== 3) throw new AppError(400, "The Phase 3 losing branch is unavailable.");
  const leaders = await phase3Candidates();
  const rankedCandidates = leaders.filter((team) => team.ready);
  // Wildcard admits move to the winning node on top of the top-30 cohort, whatever their rank or progress.
  const wildcards = (await User.find({ role: "user", teamId: { $in: PHASE3_WILDCARD_TEAM_IDS } })
    .select("teamId points registeredAt currentStoryId phaseCompletion phaseAccessRevision").lean())
    .map((team) => ({ ...team, rank: null, ready: true, state: "wildcard" }));
  const candidates = [...rankedCandidates, ...wildcards];
  const snapshot = [...leaders, ...wildcards].map(({ _id, teamId, rank, points, currentStoryId, state }) => ({ id: String(_id), teamId, rank, points: points ?? 0, currentStoryId, state }));
  return audited(actor, "phase.release", "global/phase-3", body.reason,
    { from: 2, to: 3, leaderboard: snapshot, qualifyingTeams: candidates.length, open: phaseSettings(control)[2].open }, async () => {
      if (!await GameControl.exists({ _id: "global" })) {
        try { await GameControl.create({ _id: "global" }); } catch (error) { if (error.code !== 11000) throw error; }
      }
      const opened = await GameControl.findOneAndUpdate({ _id: "global", revision: body.revision, paused: false, testingAllPhasesOpen: { $ne: true } },
        { $set: { "phases.1.open": false, "phases.2.open": false, "phases.3.open": true }, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true });
      if (!opened) throw new AppError(409, "Event settings changed. Refresh and review them.");
      let moved = [], skippedTeams = [], interrupted = false;
      // Top-30 cohort is already fully loaded; one control check covers the whole batch.
      if (candidates.length) {
        const current = await loadControl();
        if (current.paused || current.revision !== opened.revision) {
          interrupted = true;
        } else {
          const completedAt = new Date();
          ({ moved, unchanged: skippedTeams } = await moveTeamsBatch(actor, body, "phase-2-to-3/batch-1", destination.startNode, candidates, {
            fieldsFor: (team) => {
              const fields = { "phaseAccess.3": true, currentStoryId: destination.startNode };
              if (!team.phaseCompletion?.[2]) fields["phaseCompletion.2"] = completedAt;
              return fields;
            },
            matchFor: (team) => ({ _id: team._id, role: "user", currentStoryId: team.currentStoryId,
              points: team.points ?? { $in: [0, null] }, registeredAt: team.registeredAt, ...phaseRevisionFilter(team) }),
            entryFor: (team) => ({ id: String(team._id), teamId: team.teamId, rank: team.rank }),
            skipReason: "Team checkpoint, score, registration or selection changed",
          }));
        }
      }
      const losingBranch = interrupted ? { changed: 0, skipped: 0, interrupted: false, batches: 0 }
        : await moveLosingCohort(actor, body, opened, candidates.map((team) => team._id));
      interrupted = interrupted || losingBranch.interrupted;
      const changed = moved.length, skipped = skippedTeams.length + losingBranch.skipped, losing = losingBranch.changed;
      const message = `Phase 3 opened.${changed ? ` ${changed} top-${PHASE3_QUALIFIERS} team${changed === 1 ? "" : "s"} moved to ${destination.startNode}.` : ""}${losing ? ` ${losing} other Phase 2 team${losing === 1 ? "" : "s"} moved to the losing branch (${PHASE3_LOSING_START}).` : ""}${skipped ? ` ${skipped} changed teams skipped; review the audit log.` : ""}${interrupted ? " Shift stopped because event settings changed. Review the audit log before retrying." : ""}`;
      return { status: interrupted ? "failed" : "completed", value: { message, changed, losing, skipped, interrupted },
        audit: { from: 2, to: 3, destination: destination.startNode, changed, skipped, interrupted, moved, skippedTeams,
          losingBranch: { destination: PHASE3_LOSING_START, changed: losing, skipped: losingBranch.skipped, batches: losingBranch.batches }, revision: opened.revision } };
    });
}

export async function setPhaseTestingMode(actor, body) {
  const current = await loadControl();
  if (body.revision !== current.revision) throw new AppError(409, "Phase settings changed. Refresh and review them.");
  return audited(actor, "phase.testing-mode", "global", body.reason, { testingAllPhasesOpen: current.testingAllPhasesOpen === true }, async () => {
    if (!await GameControl.exists({ _id: "global" })) {
      try { await GameControl.create({ _id: "global" }); } catch (error) { if (error.code !== 11000) throw error; }
    }
    const updated = await GameControl.findOneAndUpdate({ _id: "global", revision: body.revision }, { $set: { testingAllPhasesOpen: body.enabled }, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true });
    if (!updated) throw new AppError(409, "Phase settings changed. Refresh and review them.");
    return { value: { testingAllPhasesOpen: updated.testingAllPhasesOpen, revision: updated.revision, message: body.enabled ? "All three phases are open for every player team in testing mode." : "Normal phase controls restored." }, audit: { testingAllPhasesOpen: updated.testingAllPhasesOpen, revision: updated.revision } };
  });
}

export async function selectTeamPhase(actor, id, body) {
  const team = await teamById(id);
  assertTeamConfirmation(team, body.confirmedTeamId);
  if (body.revision !== (team.phaseAccessRevision || 0)) throw new AppError(409, "Another admin changed this team's phase selection. Refresh and review it.");
  if (body.selected && !PHASES[body.phase - 1].contentAvailable) throw new AppError(400, "This phase has no story content yet.");
  if (body.selected && !phaseFinished(team, body.phase - 1)) throw new AppError(400, "This team must finish the preceding phase before it can be selected.");
  return audited(actor, "phase.team-selection", `${team.teamId}/phase-${body.phase}`, body.reason, { selected: Boolean(team.phaseAccess?.[body.phase]) }, async () => {
    const updated = await User.updateOne({ _id: id, role: "user", currentStoryId: team.currentStoryId, ...phaseRevisionFilter(team) }, { $set: { [`phaseAccess.${body.phase}`]: body.selected }, $inc: { phaseAccessRevision: 1 } });
    if (!updated.matchedCount) throw new AppError(409, "Team progress or selection changed. Refresh and review it.");
    return { value: { message: `Phase ${body.phase} ${body.selected ? "selection saved" : "access withheld"} for ${team.teamId}.` }, audit: { phase: body.phase, selected: body.selected } };
  });
}

export async function releasePhase(actor, body) {
  const current = await loadControl();
  if (body.revision !== current.revision) throw new AppError(409, "Another admin changed phase availability. Refresh and review it.");
  if (body.open && !PHASES[body.phase - 1].contentAvailable) throw new AppError(400, "This phase has no story content yet.");
  // Opening Phase 2 or 3 also shifts the qualifying cohort from the
  // preceding phase's ending into this phase's starting node.
  if (body.open && (body.phase === 2 || body.phase === 3)) {
    if (current.testingAllPhasesOpen) throw new AppError(400, "Restore normal phase access before opening this phase.");
    if (current.paused) throw new AppError(423, "Resume the event before opening this phase.");
    return body.phase === 2 ? shiftIntoPhase2(actor, body, current) : shiftIntoPhase3(actor, body, current);
  }
  return audited(actor, "phase.release", `global/phase-${body.phase}`, body.reason, { open: phaseSettings(current)[body.phase - 1].open }, async () => {
    if (!await GameControl.exists({ _id: "global" })) {
      try { await GameControl.create({ _id: "global" }); } catch (error) { if (error.code !== 11000) throw error; }
    }
    // Only Phase 1 reaches here with open:true (2/3 shift above); opening it closes the other two.
    const set = body.open ? { "phases.1.open": true, "phases.2.open": false, "phases.3.open": false } : { [`phases.${body.phase}.open`]: false };
    const updated = await GameControl.findOneAndUpdate({ _id: "global", revision: body.revision }, { $set: set, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true });
    if (!updated) throw new AppError(409, "Another admin changed phase availability. Refresh and review it.");
    return { value: { message: `Phase ${body.phase} ${body.open ? "opened for selected teams" : "closed"}.` }, audit: { phase: body.phase, open: body.open, revision: updated.revision } };
  });
}

export async function addFlag(actor, id, body) {
  const team = await teamById(id);
  assertMember(team, body.target);
  return audited(actor, "flag.create", `${team.teamId}/${body.target}`, body.reason, null, async () => {
    const flag = await Flag.create({ user: id, target: body.target, reason: body.reason, createdBy: actor._id });
    return { value: { flag }, audit: { flagId: flag._id, status: "open" } };
  });
}

export async function resolveFlag(actor, id, body) {
  const flag = await Flag.findById(id);
  if (!flag) throw new AppError(404, "Flag not found");
  if (flag.status !== "open") throw new AppError(409, "This flag is already resolved");
  return audited(actor, "flag.resolve", String(id), body.reason, { status: "open" }, async () => {
    const updated = await Flag.findOneAndUpdate({ _id: id, status: "open" }, { $set: { status: "resolved", resolvedBy: actor._id, resolvedAt: new Date(), resolution: body.reason } }, { returnDocument: "after" });
    if (!updated) throw new AppError(409, "Another admin already resolved this flag");
    return { value: { flag: updated }, audit: { status: "resolved" } };
  });
}

export async function blacklistTeam(actor, id, body) {
  const team = await teamById(id);
  assertMember(team, body.target);
  assertTeamConfirmation(team, body.confirmedTeamId);
  return audited(actor, body.active ? "blacklist.add" : "blacklist.remove", `${team.teamId}/${body.target}`, body.reason, team.blacklist?.[body.target]?.toObject() || { active: false }, async () => {
    const entry = { active: body.active, reason: body.reason, updatedAt: new Date(), updatedBy: actor._id };
    await User.updateOne({ _id: id }, { $set: { [`blacklist.${body.target}`]: entry, sessionId: "" } }, { runValidators: true });
    return { value: { message: body.active ? "Blacklist applied and existing team sessions ended" : "Blacklist lifted; the team can sign in again" }, audit: entry };
  });
}

export async function listFlags({ page, limit, status }) {
  const filter = status === "all" ? {} : { status };
  const [flags, total] = await Promise.all([Flag.find(filter).populate("user", "teamId teamLeader.name player2.name").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Flag.countDocuments(filter)]);
  return { flags, total, page, limit };
}

export async function listAudit({ page, limit }) {
  const [entries, total] = await Promise.all([Audit.find().select("actorName actorEmail action target reason status createdAt").sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(), Audit.countDocuments()]);
  return { entries, total, page, limit };
}

export async function analytics() {
  const [teams, openFlags, control] = await Promise.all([User.find({ role: "user" }).select("teamLeader.email player2.email currentStoryId blacklist minigames").lean(), Flag.countDocuments({ status: "open" }), loadControl()]);
  const checkpointMap = new Map();
  teams.forEach((team) => checkpointMap.set(team.currentStoryId, (checkpointMap.get(team.currentStoryId) || 0) + 1));
  const games = gameSummaries(teams);
  return {
    teams: teams.length,
    players: teams.reduce((count, team) => count + Number(Boolean(team.teamLeader?.email)) + Number(Boolean(team.player2?.email)), 0),
    startedTeams: teams.filter((team) => team.currentStoryId !== STORY[0].storyID).length,
    blacklistedTeams: teams.filter((team) => team.blacklist?.team?.active).length,
    blacklistedPlayers: teams.reduce((count, team) => count + ["teamLeader", "player2"].filter((key) => team[key]?.email && (team.blacklist?.team?.active || team.blacklist?.[key]?.active)).length, 0),
    openFlags,
    checkpoints: [...checkpointMap].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
    games, paused: control.paused,
    availability: { phaseFunnel: false, scoring: games.some((game) => game.totalScore !== null), hints: games.some((game) => game.totalHints !== null), activeTime: false, attempts: false },
    generatedAt: new Date(),
  };
}

export async function updateEvent(actor, body) {
  const current = await loadControl();
  if (current.revision !== body.revision) throw new AppError(409, "Another admin changed event availability. Refresh and review it.");
  return audited(actor, "event.update", "global", body.reason, current, async () => {
    if (!await GameControl.exists({ _id: "global" })) {
      try { await GameControl.create({ _id: "global" }); } catch (error) { if (error.code !== 11000) throw error; }
    }
    const control = await GameControl.findOneAndUpdate({ _id: "global", revision: body.revision }, { $set: { paused: body.paused, notice: body.notice }, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true }).lean();
    if (!control) throw new AppError(409, "Another admin changed event availability. Refresh and review it.");
    return { value: { control, message: "Event availability updated." }, audit: { paused: control.paused, notice: control.notice, revision: control.revision } };
  });
}

export async function exportTeams(query) {
  const { teams, total } = await listTeams({ ...query, page: 1, limit: 50000 });
  if (total > 50000) throw new AppError(400, "Narrow your filters before exporting more than 50,000 teams");
  const cell = (value) => {
    const raw = String(value ?? "");
    const safe = /^[\s]*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const rows = [["Team ID", "Member", "Name", "Delegate ID", "Email", "Phone", "Institute", "Registration number", "Checkpoint", "Blacklisted"]];
  for (const team of teams) for (const target of ["teamLeader", "player2"]) {
    if (!team[target]?.email) continue;
    const p = team[target];
    rows.push([team.teamId, target, p.name, p.delegateId, p.email, p.phone, p.institute, p.registrationNumber, team.currentStoryId, Boolean(team.blacklist?.team?.active || team.blacklist?.[target]?.active)]);
  }
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}
