import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import Story from "../models/storySchema.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORY_MAP_PATH = path.resolve(__dirname, "../../client/src/story/storyAssetMap.json");
const CLOUD_MAP_PATH = path.resolve(__dirname, "../../client/src/story/cloudinaryAssetMap.json");
const STORY_REAL_PATH = path.resolve(__dirname, "../story/storyreal.json");

async function main() {
  const cloudMap = JSON.parse(fs.readFileSync(CLOUD_MAP_PATH, "utf-8"));
  const storyMap = JSON.parse(fs.readFileSync(STORY_MAP_PATH, "utf-8"));

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  let updatedCount = 0;
  for (const [storyID, oldVal] of Object.entries(storyMap)) {
    let filename = oldVal;
    if (oldVal.includes("/")) {
      filename = oldVal.split("/").pop();
    }

    if (cloudMap[filename]) {
      const newUrl = cloudMap[filename];
      storyMap[storyID] = newUrl;
      await Story.updateOne({ storyID }, { $set: { backgroundImg: newUrl } });
      updatedCount++;
    }
  }

  fs.writeFileSync(STORY_MAP_PATH, JSON.stringify(storyMap, null, 2));

  // Update storyreal.json
  const localStories = JSON.parse(fs.readFileSync(STORY_REAL_PATH, "utf-8"));
  for (const node of localStories) {
    if (storyMap[node.storyID]) {
      node.backgroundImg = storyMap[node.storyID];
    }
  }
  fs.writeFileSync(STORY_REAL_PATH, JSON.stringify(localStories, null, 2));

  console.log(`SUCCESSFULLY_UPDATED_TO_JFOGYCON: ${updatedCount} nodes!`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
