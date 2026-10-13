import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function resetMG12() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error("MONGO_URI not found");
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB.");

  // Remove MG12 from all users' minigames array
  const pullResult = await mongoose.connection.collection("users").updateMany(
    {},
    {
      $pull: { minigames: { minigameId: "MG12" } }
    }
  );
  console.log(`Cleared MG12 session from ${pullResult.modifiedCount} user(s).`);

  // Set all test teams to 2_MG12
  const storyResult = await mongoose.connection.collection("users").updateMany(
    {},
    { $set: { currentStoryId: "2_MG12" } }
  );
  console.log(`Positioned ${storyResult.modifiedCount} user(s) at story node 2_MG12.`);

  const users = await mongoose.connection.collection("users").find({}).toArray();
  for (const u of users) {
    const hasMG12 = (u.minigames || []).some((m) => m.minigameId === "MG12");
    console.log(`Team [${u.teamId}] -> currentStoryId: ${u.currentStoryId}, MG12 active: ${hasMG12}`);
  }

  await mongoose.disconnect();
  console.log("Disconnected from MongoDB.");
}

resetMG12().catch((err) => {
  console.error("Error resetting MG12:", err);
  process.exit(1);
});
