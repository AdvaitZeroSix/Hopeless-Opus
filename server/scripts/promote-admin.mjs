import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/user.js";

const [teamId, confirmation] = process.argv.slice(2);
if (!teamId || confirmation !== "--confirm") {
  console.error("Usage: node scripts/promote-admin.mjs TEAM_ID --confirm\nUse a dedicated staff account. This grants admin access to both team member emails and ends existing sessions.");
  process.exit(1);
}
if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
try {
  await mongoose.connect(process.env.MONGO_URI);
  const team = await User.findOneAndUpdate({ teamId }, { $set: { role: "admin", sessionId: "" } }, { returnDocument: "after", runValidators: true }).select("teamId");
  if (!team) throw new Error("No registered account has that Team ID");
  console.log(`Admin access granted to ${team.teamId}. Sign in again at /login.`);
} finally {
  await mongoose.disconnect();
}
