// Deletes every user document created by phase2/minigames-load-test.js,
// identified by the "P2MGTEST-" teamId prefix (see
// server/sim/utils/randomTeam.js). Run this after that script so repeat
// runs start from a clean collection and real registrations never share a
// DB with test data.
//
// Usage: node server/sim/phase2/cleanup-minigame-test-data.js

import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../../db/db.js";
import User from "../../models/user.js";

const PHASE2_MINIGAME_TEST_TEAM_ID_PREFIX = "P2MGTEST-";

async function main() {
  await connectDB();

  const result = await User.deleteMany({
    teamId: { $regex: `^${PHASE2_MINIGAME_TEST_TEAM_ID_PREFIX}` },
  });

  console.log(`Deleted ${result.deletedCount} Phase 2 minigame-test team(s).`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Cleanup failed:", err);
  process.exit(1);
});
