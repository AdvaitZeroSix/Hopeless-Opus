// Deletes every user document created by a sim script, identified by the
// shared "LOADTEST-" teamId prefix (see server/sim/utils/randomTeam.js).
// Run this after register-load-test.js so repeat runs start from a clean
// collection and real registrations never share a DB with test data.
//
// Usage: node server/sim/phase1/cleanup-load-test-data.js

import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../../db/db.js";
import User from "../../models/user.js";
import { LOAD_TEST_TEAM_ID_PREFIX } from "../utils/randomTeam.js";

async function main() {
  await connectDB();

  const result = await User.deleteMany({
    teamId: { $regex: `^${LOAD_TEST_TEAM_ID_PREFIX}` },
  });

  console.log(`Deleted ${result.deletedCount} load-test team(s).`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Cleanup failed:", err);
  process.exit(1);
});
