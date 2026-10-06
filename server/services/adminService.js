import crypto from "node:crypto";
import User from "../models/user.js";
import Flag from "../models/moderationFlag.js";
import Audit from "../models/adminAudit.js";
import GameControl from "../models/gameControl.js";
import MinigameSession from "../models/minigameSession.js";
import { hashPassword } from "../utils/password.js";
import AppError from "../utils/AppError.js";
import { STORY, STORY_BY_ID, loadControl, isMinigame } from "./storyContent.js";
import { assertTeamEmailConfigured, sendTeamPasswordEmail } from "../utils/email.js";

export const TEAM_FIELDS = "teamId teamLeader player2 currentStoryId blacklist mustChangePassword";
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
  const log = await Audit.create({ actor: actor._id, actorName: actor.name, action, target, reason, before });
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
  assertTeamEmailConfigured();
  const emails = [...new Set([team.teamLeader?.email, team.player2?.email].filter(Boolean))];
  return audited(actor, "password.reset", team.teamId, body.reason, { password: "redacted" }, async () => {
    const password = crypto.randomBytes(18).toString("base64url");
    const updated = await User.updateOne({ _id: team._id, role: "user", password: team.password }, { $set: { password: await hashPassword(password), sessionId: "", resetPasswordToken: null, resetPasswordExpires: null, mustChangePassword: true } });
    if (!updated.matchedCount) throw new AppError(409, "The team or password changed. Refresh before trying again.");
    const sent = await Promise.allSettled(emails.map((email) => sendTeamPasswordEmail(email, team.teamId, password)));
    const delivery = sent.map((result, i) => ({ email: emails[i], status: result.status === "fulfilled" ? "accepted" : "failed" }));
    const failed = delivery.filter((entry) => entry.status === "failed");
    const message = failed.length
      ? `The shared password was changed, but email failed for ${failed.map((entry) => entry.email).join(", ")}. Retry the reset to generate and send a new password to both members.`
      : "Shared password reset. The email provider accepted the new password email for both registered members; existing sessions have ended.";
    return { status: failed.length ? "failed" : "completed", value: { message, passwordChanged: true, delivery, warning: Boolean(failed.length) }, audit: { password: "redacted", sessionsRevoked: true, mustChangePassword: true, delivery } };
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
  const [entries, total] = await Promise.all([Audit.find().select("actorName action target reason status createdAt").sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(), Audit.countDocuments()]);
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
