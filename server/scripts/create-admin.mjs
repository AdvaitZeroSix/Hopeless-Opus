import "dotenv/config";
import mongoose from "mongoose";
import crypto from "crypto";
import User from "../models/user.js";
import { hashPassword } from "../utils/password.js";

const [name, email, phone, password] = process.argv.slice(2);
if (!name || !email || !phone || !password) {
  console.error("Usage: node scripts/create-admin.mjs \"Full Name\" email@example.com 9999999999 yourPassword");
  process.exit(1);
}
if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");

const generateCode = (digits) => crypto.randomInt(0, 10 ** digits).toString().padStart(digits, "0");

async function generateUniqueTeamId() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = `TEAM${generateCode(5)}`;
    if (!(await User.exists({ teamId: candidate }))) return candidate;
  }
  throw new Error("Could not generate a unique Team ID");
}

async function generateUniqueDelegateId() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = `DEL-${generateCode(6)}`;
    const exists = await User.exists({
      $or: [{ "teamLeader.delegateId": candidate }, { "player2.delegateId": candidate }],
    });
    if (!exists) return candidate;
  }
  throw new Error("Could not generate a unique Delegate ID");
}

try {
  await mongoose.connect(process.env.MONGO_URI);

  const cleanEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ "teamLeader.email": cleanEmail });
  if (existing) throw new Error(`An account already exists for ${cleanEmail} (teamId ${existing.teamId})`);

  const teamId = await generateUniqueTeamId();
  const delegateId = await generateUniqueDelegateId();
  const hashedPassword = await hashPassword(password);

  const user = await User.create({
    teamId,
    role: "admin",
    teamLeader: {
      name: String(name).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      delegateId,
    },
    password: hashedPassword,
  });

  console.log(`Admin account created.\nTeam ID: ${user.teamId}\nEmail: ${user.teamLeader.email}\nSign in at /login.`);
} finally {
  await mongoose.disconnect();
}
