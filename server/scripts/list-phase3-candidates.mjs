// Read-only: lists the current Phase 3 qualifier cohort (top 30) exactly as
// adminService.phase3Candidates() would compute it. No writes to the DB.
// Run: node scripts/list-phase3-candidates.mjs
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/user.js";
import { topLeaderboardTeams } from "../services/leaderboardService.js";
import { STORY_BY_ID, STORY_PHASE, PHASES, phaseEndingIds, isPhaseEnding } from "../services/storyContent.js";

const PHASE3_QUALIFIERS = 30;
const PHASE3_WILDCARD_TEAM_IDS = ["TECHTEAM10517", "TECHTEAM11385"];
const reachableFrom = (start) => {
  const seen = new Set(STORY_BY_ID.has(start) ? [start] : []);
  for (const id of seen) STORY_BY_ID.get(id)?.nextID.forEach((next) => seen.add(next));
  return seen;
};

await mongoose.connect(process.env.MONGO_URI, { readPreference: "secondaryPreferred" });

const PHASE3_NODE_IDS = [...STORY_PHASE.entries()].filter(([, phase]) => phase === 3).map(([id]) => id);
const PHASE3_MAIN_NODES = reachableFrom(PHASES[2].startNode);
const PHASE3_MAIN_NODE_IDS = PHASE3_NODE_IDS.filter((id) => PHASE3_MAIN_NODES.has(id));

const candidates = (await topLeaderboardTeams(
  { currentStoryId: { $in: [...phaseEndingIds(2), ...PHASE3_MAIN_NODE_IDS] } },
  PHASE3_QUALIFIERS
)).map((team, index) => ({
  rank: index + 1,
  teamId: team.teamId,
  points: team.points ?? 0,
  registeredAt: team.registeredAt,
  currentStoryId: team.currentStoryId,
  ready: isPhaseEnding(team.currentStoryId, 2),
  state: STORY_PHASE.get(team.currentStoryId) === 3 ? "already_in_phase_3" : "ready",
}));

const wildcards = (await User.find({ role: "user", teamId: { $in: PHASE3_WILDCARD_TEAM_IDS } })
  .select("teamId points registeredAt currentStoryId").lean())
  .map((team) => ({ rank: null, teamId: team.teamId, points: team.points ?? 0, registeredAt: team.registeredAt,
    currentStoryId: team.currentStoryId, ready: true, state: "wildcard" }));

const winners = [...candidates, ...wildcards];
console.log(JSON.stringify(winners, null, 2));
console.log(`\nRanked candidates fetched: ${candidates.length} (cap ${PHASE3_QUALIFIERS})`);
console.log(`Wildcard admits found: ${wildcards.length} of ${PHASE3_WILDCARD_TEAM_IDS.length}`);
console.log(`Total teams moving to the Phase 3 winning node: ${winners.length}`);

await mongoose.disconnect();
