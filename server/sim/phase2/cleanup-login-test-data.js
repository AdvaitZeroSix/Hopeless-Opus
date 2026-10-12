// Deletes every user document created by login-load-test.js, identified by
// the "P2LOGIN-" teamId prefix (see server/sim/utils/randomTeam.js). Run
// this after login-load-test.js so repeat runs start from a clean
// collection and real registrations never share a DB with test data.
//
// Usage: node server/sim/phase2/cleanup-login-test-data.js

import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../../db/db.js";
import User from "../../models/user.js";

const LOGIN_TEST_TEAM_ID_PREFIX = "P2LOGIN-";

async function main() {
  await connectDB();

  const result = await User.deleteMany({
    teamId: { $regex: `^${LOGIN_TEST_TEAM_ID_PREFIX}` },
  });

  console.log(`Deleted ${result.deletedCount} login-test team(s).`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Cleanup failed:", err);
  process.exit(1);
});
