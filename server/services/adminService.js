import crypto from "node:crypto";
import User from "../models/user.js";
import Flag from "../models/moderationFlag.js";
import Audit from "../models/adminAudit.js";
import GameControl from "../models/gameControl.js";
import MinigameSession from "../models/minigameSession.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import AppError from "../utils/AppError.js";
import { STORY, STORY_BY_ID, STORY_PHASE, PHASES, loadControl, invalidateControlCache, isMinigame, phaseEndingIds, isPhaseEnding } from "./storyContent.js";
import { phaseFinished, phaseSettings, phaseStatus, phaseRevisionFilter } from "./phaseAccess.js";

export const TEAM_FIELDS = "teamId teamLeader player2 currentStoryId blacklist mustChangePassword phaseAccess phaseAccessRevision phaseCompletion";
const targets = ["team", "teamLeader", "player2"];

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

const completedPhaseFilter = (phase) => ({ $or: [{ [`phaseCompletion.${phase - 1}`]: { $exists: true, $ne: null } }, { currentStoryId: { $in: phaseEndingIds(phase - 1) } }] });

// Top 30 Phase 2 finishers (same sort as the leaderboard) start Phase 3 at
// the win node; every other finisher starts at the lose node.
const PHASE3_WIN_COUNT = 30;

async function shiftPhase2To3(actor, body, control) {
  const source = PHASES[1], winNode = PHASES[2].startNode, loseNode = PHASES[2].loseStartNode;
  const startedAt = new Date();
  const endings = phaseEndingIds(2);
  const finishers = await User.find({ role: "user", $or: [{ "phaseCompletion.2": { $exists: true, $ne: null } }, { currentStoryId: { $in: endings } }] })
    .select("_id").sort({ points: -1, registeredAt: 1 }).lean();
  if (!finishers.length) throw new AppError(400, "No teams have finished Phase 2.");
  // Ranking is by points but batch iteration is by _id, so the upper bound
  // must be the newest team (as in the 1_to_2 shift), not the lowest-ranked one.
  const lastTeam = await User.findOne({ role: "user" }).select("_id").sort({ _id: -1 }).lean();
  const lastId = lastTeam._id;
  const winners = new Set(finishers.slice(0, PHASE3_WIN_COUNT).map((team) => String(team._id)));
  return audited(actor, "phase.shift", "phase-2-to-3", body.reason,
    { from: 2, to: 3, endings, qualifyingTeams: finishers.length, winners: winners.size, open: phaseSettings(control)[2].open }, async () => {
      if (!await GameControl.exists({ _id: "global" })) {
        try { await GameControl.create({ _id: "global" }); } catch (error) { if (error.code !== 11000) throw error; }
      }
      const opened = await GameControl.findOneAndUpdate({ _id: "global", revision: body.revision, paused: false },
        { $set: { "phases.3.open": true }, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true });
      if (!opened) throw new AppError(409, "Event settings changed. Refresh and review them.");
      invalidateControlCache();
      let cursor, changed = 0, skipped = 0, winChanged = 0, interrupted = false, batch = 0;
      while (true) {
        const current = await loadControl();
        if (current.revision !== opened.revision || current.paused) { interrupted = true; break; }
        const teams = await User.find({ role: "user", _id: { ...(cursor ? { $gt: cursor } : {}), $lte: lastId }, $or: [{ "phaseCompletion.2": { $exists: true, $ne: null } }, { currentStoryId: { $in: endings } }] })
          .select("teamId currentStoryId phaseAccessRevision phaseCompletion").sort({ _id: 1 }).limit(200).lean();
        if (!teams.length) break;
        cursor = teams.at(-1)._id;
        await audited(actor, "phase.shift-batch", `phase-2-to-3/batch-${++batch}`, body.reason,
          { teams: teams.map((team) => ({ id: String(team._id), teamId: team.teamId, currentStoryId: team.currentStoryId })) }, async () => {
            const moved = [], unchanged = [];
            for (const team of teams) {
              const destination = winners.has(String(team._id)) ? winNode : loseNode;
              const fields = { "phaseAccess.3": true, currentStoryId: destination };
              if (!team.phaseCompletion?.[2]) fields["phaseCompletion.2"] = startedAt;
              const updated = await User.updateOne({ _id: team._id, role: "user", currentStoryId: { $in: endings }, ...phaseRevisionFilter(team) },
                { $set: fields, $inc: { phaseAccessRevision: 1 } });
              const entry = { id: String(team._id), teamId: team.teamId, destination };
              if (updated.matchedCount) { moved.push(entry); if (destination === winNode) winChanged += 1; }
              else unchanged.push({ ...entry, reason: "Team progress or selection changed" });
            }
            changed += moved.length; skipped += unchanged.length;
            return { value: null, audit: { changed: moved, skipped: unchanged } };
          });
      }
      const loseChanged = changed - winChanged;
      const message = `${winChanged} team${winChanged === 1 ? "" : "s"} moved to ${winNode} and ${loseChanged} to ${loseNode}.${skipped ? ` ${skipped} changed teams skipped; review the audit log.` : ""}${interrupted ? " Shift stopped because event settings changed. Review the audit log before retrying." : ""}`;
      return { status: interrupted ? "failed" : "completed", value: { message, changed, winChanged, loseChanged, skipped, interrupted },
        audit: { from: 2, to: 3, winNode, loseNode, changed, winChanged, loseChanged, skipped, interrupted, batches: batch, revision: opened.revision } };
    });
}

export async function phaseOverview() {
  const [control, teams] = await Promise.all([loadControl(), User.find({ role: "user" }).select("currentStoryId phaseAccess phaseCompletion").lean()]);
  return { revision: control.revision, paused: control.paused, phases: phaseSettings(control).map((phase) => ({ ...phase, eligible: phase.phase === 1 ? teams.length : teams.filter((team) => phaseFinished(team, phase.phase - 1)).length, waiting: phase.phase === 1 ? 0 : teams.filter((team) => isPhaseEnding(team.currentStoryId, phase.phase - 1)).length, teamsHere: teams.filter((team) => STORY_PHASE.get(team.currentStoryId) === phase.phase).length, finished: teams.filter((team) => phaseFinished(team, phase.phase)).length, selected: phase.phase === 1 ? teams.length : teams.filter((team) => team.phaseAccess?.[phase.phase]).length })) };
}

export async function phaseTeams({ phase, search, filter, page, limit }) {
  const query = { role: "user" };
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = ["teamId", "teamLeader.name", "player2.name", "teamLeader.delegateId", "player2.delegateId"].map((key) => ({ [key]: pattern }));
  }
  if (filter === "selected") query[`phaseAccess.${phase}`] = true;
  if (filter === "ready") query.$and = [completedPhaseFilter(phase)];
  const [teams, total, control] = await Promise.all([User.find(query).select(TEAM_FIELDS).sort({ teamId: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(), User.countDocuments(query), loadControl()]);
  return { teams: teams.map((team) => ({ ...team, phaseAccessRevision: team.phaseAccessRevision || 0, access: phaseStatus(team, control, phase) })), total, page, limit };
}

// The cohort is computed on the server; clients cannot supply team IDs or nodes.
export async function shiftPhase(actor, body) {
  const control = await loadControl();
  if (body.revision !== control.revision) throw new AppError(409, "Phase availability changed. Refresh and review it.");
  if (control.paused) throw new AppError(423, "Resume the event before shifting teams.");
  if (body.transition === "2_to_3") return shiftPhase2To3(actor, body, control);
  const source = PHASES[0], destination = PHASES[1];
  const startedAt = new Date();
  const lastTeam = await User.findOne({ role: "user" }).select("_id").sort({ _id: -1 }).lean();
  const cohort = { role: "user", currentStoryId: source.endNode, _id: { $lte: lastTeam?._id || null } };
  const total = await User.countDocuments(cohort);
  if (!total) throw new AppError(400, "No teams are at the final node of Phase 1.");
  return audited(actor, "phase.shift", "phase-1-to-2", body.reason,
    { from: 1, to: 2, ending: source.endNode, qualifyingTeams: total, open: phaseSettings(control)[1].open }, async () => {
      if (!await GameControl.exists({ _id: "global" })) {
        try { await GameControl.create({ _id: "global" }); } catch (error) { if (error.code !== 11000) throw error; }
      }
      // Opening and claiming this shift use the same revision as event controls.
      const opened = await GameControl.findOneAndUpdate({ _id: "global", revision: body.revision, paused: false },
        { $set: { "phases.2.open": true }, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true });
      if (!opened) throw new AppError(409, "Event settings changed. Refresh and review them.");
      invalidateControlCache();
      let cursor, changed = 0, skipped = 0, interrupted = false, batch = 0;
      // Bounded batches avoid a team-count cap and oversized audit documents.
      while (true) {
        const current = await loadControl();
        if (current.revision !== opened.revision || current.paused) { interrupted = true; break; }
        const teams = await User.find({ ...cohort, ...(cursor ? { _id: { $gt: cursor, $lte: lastTeam._id } } : {}) })
          .select("teamId currentStoryId phaseAccessRevision phaseCompletion").sort({ _id: 1 }).limit(200).lean();
        if (!teams.length) break;
        cursor = teams.at(-1)._id;
        await audited(actor, "phase.shift-batch", `phase-1-to-2/batch-${++batch}`, body.reason,
          { teams: teams.map((team) => ({ id: String(team._id), teamId: team.teamId, currentStoryId: team.currentStoryId })) }, async () => {
            const moved = [], unchanged = [];
            for (const team of teams) {
              const fields = { "phaseAccess.2": true, currentStoryId: destination.startNode };
              if (!team.phaseCompletion?.[1]) fields["phaseCompletion.1"] = startedAt;
              const updated = await User.updateOne({ _id: team._id, role: "user", currentStoryId: source.endNode, ...phaseRevisionFilter(team) },
                { $set: fields, $inc: { phaseAccessRevision: 1 } });
              const entry = { id: String(team._id), teamId: team.teamId };
              if (updated.matchedCount) moved.push(entry);
              else unchanged.push({ ...entry, reason: "Team progress or selection changed" });
            }
            changed += moved.length; skipped += unchanged.length;
            return { value: null, audit: { changed: moved, skipped: unchanged, destination: destination.startNode } };
          });
      }
      const message = `${changed} team${changed === 1 ? "" : "s"} moved to Phase 2.${skipped ? ` ${skipped} changed teams skipped; review the audit log.` : ""}${interrupted ? " Shift stopped because event settings changed. Review the audit log before retrying." : ""}`;
      return { status: interrupted ? "failed" : "completed", value: { message, changed, skipped, interrupted },
        audit: { from: 1, to: 2, destination: destination.startNode, changed, skipped, interrupted, batches: batch, revision: opened.revision } };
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
  return audited(actor, "phase.release", `global/phase-${body.phase}`, body.reason, { open: phaseSettings(current)[body.phase - 1].open }, async () => {
    if (!await GameControl.exists({ _id: "global" })) {
      try { await GameControl.create({ _id: "global" }); } catch (error) { if (error.code !== 11000) throw error; }
    }
    const updated = await GameControl.findOneAndUpdate({ _id: "global", revision: body.revision }, { $set: { [`phases.${body.phase}.open`]: body.open }, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true });
    if (!updated) throw new AppError(409, "Another admin changed phase availability. Refresh and review it.");
    invalidateControlCache();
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
  const [teams, openFlags, control, sessions] = await Promise.all([User.find({ role: "user" }).select("teamLeader.email player2.email currentStoryId blacklist").lean(), Flag.countDocuments({ status: "open" }), loadControl(), MinigameSession.find({ user: { $in: await User.distinct("_id", { role: "user" }) } }).select("minigameId startedAt completed completedAt").lean()]);
  const checkpointMap = new Map();
  teams.forEach((team) => checkpointMap.set(team.currentStoryId, (checkpointMap.get(team.currentStoryId) || 0) + 1));
  const games = STORY.filter((node) => isMinigame(node.storyID)).map((node) => {
    const recorded = sessions.filter((session) => session.minigameId === node.storyID || session.minigameId.toLowerCase() === node.storyID.replace(/^(2_)?MG/i, "$1M").toLowerCase());
    const durations = recorded.filter((s) => s.completed && s.startedAt && s.completedAt && s.completedAt >= s.startedAt).map((s) => (s.completedAt - s.startedAt) / 1000).sort((a, b) => a - b);
    const middle = Math.floor(durations.length / 2);
    return { id: node.storyID, currentlyHere: checkpointMap.get(node.storyID) || 0, recordedSessions: recorded.length, completed: recorded.length ? recorded.filter((s) => s.completed).length : null, medianWallSeconds: durations.length ? (durations.length % 2 ? durations[middle] : (durations[middle - 1] + durations[middle]) / 2) : null };
  });
  return {
    teams: teams.length,
    players: teams.reduce((count, team) => count + Number(Boolean(team.teamLeader?.email)) + Number(Boolean(team.player2?.email)), 0),
    startedTeams: teams.filter((team) => team.currentStoryId !== STORY[0].storyID).length,
    blacklistedTeams: teams.filter((team) => team.blacklist?.team?.active).length,
    blacklistedPlayers: teams.reduce((count, team) => count + ["teamLeader", "player2"].filter((key) => team[key]?.email && (team.blacklist?.team?.active || team.blacklist?.[key]?.active)).length, 0),
    openFlags,
    checkpoints: [...checkpointMap].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
    games, paused: control.paused,
    availability: { phaseFunnel: false, scoring: false, hints: false, activeTime: false, attempts: false },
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
    invalidateControlCache();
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
