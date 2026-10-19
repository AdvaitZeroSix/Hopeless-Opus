import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/user.js";
import { hashPassword } from "../utils/password.js";

const [email, newPassword] = process.argv.slice(2);
if (!email || !newPassword) {
  console.error("Usage: node scripts/set-password.mjs email@example.com newPassword");
  process.exit(1);
}
if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");

try {
  await mongoose.connect(process.env.MONGO_URI);
  const hashed = await hashPassword(newPassword);
  const user = await User.findOneAndUpdate(
    { "teamLeader.email": String(email).trim().toLowerCase() },
    { $set: { password: hashed, sessionId: "" } },
    { new: true }
  ).select("teamId teamLeader.email");
  if (!user) throw new Error("No account found for " + email);
  console.log(`Password updated for ${user.teamId} (${user.teamLeader.email}).`);
} finally {
  await mongoose.disconnect();
}
