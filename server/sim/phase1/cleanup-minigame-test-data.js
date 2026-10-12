// Deletes every user document created by minigames-load-test.js, identified
// by the "MGTEST-" teamId prefix (see server/sim/utils/randomTeam.js). Run
// this after minigames-load-test.js so repeat runs start from a clean
// collection and real registrations never share a DB with test data.
//
// Usage: node server/sim/phase1/cleanup-minigame-test-data.js

import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../../db/db.js";
import User from "../../models/user.js";

const MINIGAME_TEST_TEAM_ID_PREFIX = "MGTEST-";

async function main() {
  await connectDB();

  const result = await User.deleteMany({
    teamId: { $regex: `^${MINIGAME_TEST_TEAM_ID_PREFIX}` },
  });

  console.log(`Deleted ${result.deletedCount} minigame-test team(s).`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Cleanup failed:", err);
  process.exit(1);
});
