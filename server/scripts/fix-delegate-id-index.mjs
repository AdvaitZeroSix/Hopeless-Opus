import "dotenv/config";
import mongoose from "mongoose";

if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");

const TARGETS = ["teamLeader.delegateId_1", "player2.delegateId_1"];

try {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  console.log(`Connected to database: ${db.databaseName}`);

  const indexes = await db.collection("users").indexes();
  console.log("Current indexes on users:");
  for (const idx of indexes) console.log(` - ${idx.name} unique=${!!idx.unique} sparse=${!!idx.sparse}`);

  for (const name of TARGETS) {
    const existing = indexes.find((i) => i.name === name);
    if (!existing) {
      console.log(`\n${name}: not found, skipping.`);
      continue;
    }
    if (existing.sparse) {
      console.log(`\n${name}: already sparse, skipping.`);
      continue;
    }
    const field = name.replace(/_1$/, "");
    console.log(`\n${name}: non-sparse unique index found — dropping and recreating as sparse.`);
    await db.collection("users").dropIndex(name);
    await db.collection("users").createIndex({ [field]: 1 }, { unique: true, sparse: true, name });
    console.log(`${name}: recreated as unique+sparse.`);
  }

  console.log("\nFinal indexes on users:");
  for (const idx of await db.collection("users").indexes()) {
    console.log(` - ${idx.name} unique=${!!idx.unique} sparse=${!!idx.sparse}`);
  }
} finally {
  await mongoose.disconnect();
}
