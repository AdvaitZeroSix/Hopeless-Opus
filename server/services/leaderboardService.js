import User from "../models/user.js";

// Shared ordering for public/admin rankings; exact ties are deterministic.
export const LEADERBOARD_SORT = { points: -1, registeredAt: 1, _id: 1 };
export async function publicLeaderboard() {
  const teams = await User.find({ role: "user" }).select("teamId teamLeader.name points registeredAt").sort(LEADERBOARD_SORT).lean();
  return teams.map((team, index) => ({ rank: index + 1, teamId: team.teamId, name: team.teamLeader?.name || team.teamId, points: team.points ?? 0 }));
}
export async function adminLeaderboard({ search, page, limit }) {
  const filter = {};
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = ["teamId", "teamLeader.name", "teamLeader.delegateId", "player2.name", "player2.delegateId"].map((field) => ({ [field]: pattern }));
  }
  const [result] = await User.aggregate([
    { $match: { role: "user" } },
    // Document numbering accepts one sort field; this object encodes the shared tie-breaks.
    { $set: { _leaderboardOrder: { points: { $multiply: [-1, { $ifNull: ["$points", 0] }] }, registeredAt: "$registeredAt", id: "$_id" } } },
    { $setWindowFields: { sortBy: { _leaderboardOrder: 1 }, output: { rank: { $documentNumber: {} } } } },
    { $match: filter }, { $sort: { rank: 1 } },
    { $facet: { count: [{ $count: "total" }], teams: [
      { $skip: (page - 1) * limit }, { $limit: limit },
      { $project: { teamId: 1, rank: 1, points: { $ifNull: ["$points", 0] },
        "teamLeader.name": 1, "teamLeader.delegateId": 1, "player2.name": 1, "player2.delegateId": 1,
        top30: { $lte: ["$rank", 30] }, hintsUsed: { $sum: "$minigames.hintsUsed" },
        gamesCompleted: { $size: { $filter: { input: { $ifNull: ["$minigames", []] }, as: "game", cond: { $eq: ["$$game.completed", true] } } } } } }
    ] } }
  ]);
  return { teams: result.teams, total: result.count[0]?.total || 0, page, limit };
}

// Same ordering as both leaderboards. `filter` qualifies teams before the cut,
// so a lower-ranked qualifier takes the slot of a leader who doesn't qualify.
export async function topLeaderboardTeams(filter = {}, limit = 30) {
  return User.find({ role: "user", ...filter }).select("teamId points registeredAt currentStoryId phaseCompletion phaseAccessRevision").sort(LEADERBOARD_SORT).limit(limit).lean();
}
