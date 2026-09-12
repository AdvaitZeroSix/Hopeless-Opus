import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Story from "../models/storySchema.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/hopeless_opus";
    const conn = await mongoose.connect(mongoUri);
    console.log(`[Database] MongoDB connected: ${conn.connection.host}`);

    // Auto-seeding check
    const storyCount = await Story.countDocuments();
    if (storyCount === 0) {
      console.log("[Database] Story collection is empty. Auto-seeding from storyreal.json...");
      const storyPath = path.join(__dirname, "../story/storyreal.json");
      if (fs.existsSync(storyPath)) {
        const stories = JSON.parse(fs.readFileSync(storyPath, "utf-8"));
        await Story.insertMany(stories);
        console.log(`[Database] Successfully seeded ${stories.length} story nodes!`);
      } else {
        console.warn(`[Database] Warning: Seed file not found at ${storyPath}`);
      }
    } else {
      console.log(`[Database] Story collection already populated (${storyCount} nodes found).`);
    }
  } catch (err) {
    console.error(`[Database] Connection error: ${err.message}`);
    process.exit(1);
  }
};

export default connectDB;
