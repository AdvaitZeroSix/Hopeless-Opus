import User from "../models/user.js";
import { STORY, isMinigame } from "./storyContent.js";
import { MINIGAME_RULES, normalizeMinigameId } from "../config/minigameRules.js";
import AppError from "../utils/AppError.js";

export const analyticsGameId = (id) => typeof id === "string" && id.trim() ? normalizeMinigameId(id.trim().replace(/^3_/i, "")) : null;
const number = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
export const completionSeconds = (record) => record.completed === true && record.skipped !== true && number(record.timeTakenSeconds) !== null && record.timeTakenSeconds >= 0 ? record.timeTakenSeconds : null;

export function gameSummaries(teams) {
  const groups = new Map();
  const add = (id) => {
    if (!groups.has(id)) groups.set(id, { id, storyIds: [], currentlyHere: 0, recordedSessions: 0, teamIds: new Set(), records: [] });
    return groups.get(id);
  };
  for (const node of STORY.filter((node) => isMinigame(node.storyID))) add(analyticsGameId(node.storyID)).storyIds.push(node.storyID);
  for (const id of Object.keys(MINIGAME_RULES)) add(id);
  for (const team of teams) {
    if (isMinigame(team.currentStoryId)) add(analyticsGameId(team.currentStoryId)).currentlyHere++;
    for (const record of team.minigames || []) {
      const id = analyticsGameId(record.minigameId);
      if (!id) continue;
      const group = add(id);
      group.recordedSessions++;
      group.teamIds.add(String(team._id));
      group.records.push(record);
    }
  }
  return [...groups.values()].map(({ teamIds, records, ...group }) => {
    const durations = records.map(completionSeconds).filter((value) => value !== null).sort((a, b) => a - b);
    const middle = Math.floor(durations.length / 2);
    const sum = (field) => { const values = records.map((record) => number(record[field])).filter((value) => value !== null); return values.length ? values.reduce((total, value) => total + value, 0) : null; };
    return { ...group, teamsRecorded: teamIds.size, completed: records.length ? records.filter((record) => record.completed === true).length : null,
      medianWallSeconds: durations.length ? (durations.length % 2 ? durations[middle] : (durations[middle - 1] + durations[middle]) / 2) : null,
      totalHints: sum("hintsUsed"), totalScore: sum("score") };
  });
}

export async function gameTeamAnalytics(gameId, { search, page, limit }) {
  const key = analyticsGameId(gameId);
  const suffix = key.slice(2);
  // Use current story aliases too: staging folds MG1BD into MG1B.
  const bases = [key, ...STORY.filter((node) => isMinigame(node.storyID) && analyticsGameId(node.storyID) === key).map((node) => node.storyID.toUpperCase().replace(/^(?:[123]_)+/, ""))];
  const aliases = [...new Set(bases.flatMap((id) => {
    const tail = id.startsWith("MG") ? id.slice(2) : id.startsWith("M") ? id.slice(1) : suffix;
    return ["", "1_", "2_", "3_"].flatMap((prefix) => [prefix + `MG${tail}`, prefix + `M${tail}`, prefix + tail]);
  }))];
  const match = { role: "user" };
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    match.$or = ["teamId", "teamLeader.name", "teamLeader.delegateId", "player2.name", "player2.delegateId"].map((field) => ({ [field]: pattern }));
  }
  const [result] = await User.aggregate([
    { $match: match }, { $unwind: { path: "$minigames", includeArrayIndex: "recordIndex" } },
    { $match: { $expr: { $in: [{ $toUpper: { $trim: { input: "$minigames.minigameId" } } }, aliases] } } },
    { $sort: { teamId: 1, _id: 1, recordIndex: 1 } },
    { $facet: { count: [{ $count: "total" }], teams: [{ $skip: (page - 1) * limit }, { $limit: limit },
      { $project: { _id: 0, userId: "$_id", teamId: 1, "teamLeader.name": 1, "teamLeader.delegateId": 1, "player2.name": 1, "player2.delegateId": 1, recordIndex: 1, record: "$minigames" } }] } },
  ]);
  const catalogued = STORY.some((node) => isMinigame(node.storyID) && analyticsGameId(node.storyID) === key) || MINIGAME_RULES[key];
  if (!catalogued && !result.count.length && !await User.exists({ role: "user", "minigames.minigameId": { $in: aliases.map((value) => new RegExp(`^\\s*${value}\\s*$`, "i")) } })) throw new AppError(404, "Game not found");
  return { gameId: key, teams: result.teams.map((team) => ({ ...team, completionSeconds: completionSeconds(team.record) })), total: result.count[0]?.total || 0, page, limit };
}
