import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import Story from "../models/storySchema.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_STORY_DIR = path.resolve(__dirname, "../../client/public/story");
const SRC_ASSETS_DIR = path.resolve(__dirname, "../../client/src/assets");
const CLOUDINARY_MAP_PATH = path.resolve(__dirname, "../../client/src/story/cloudinaryAssetMap.json");
const STORY_ASSET_MAP_PATH = path.resolve(__dirname, "../../client/src/story/storyAssetMap.json");
const STORY_JSON_PATH = path.resolve(__dirname, "../story/storyreal.json");

const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const VIDEO_EXTS = new Set([".mp4", ".webm"]);

function getOptimizedUrl(secureUrl) {
  if (!secureUrl) return secureUrl;
  return secureUrl.replace("/upload/", "/upload/f_auto,q_auto/");
}

// Recursively gather files
function getFilesRecursively(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      getFilesRecursively(fullPath, fileList);
    } else {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

async function uploadFile(filePath, cloudFolder, publicId, resourceType) {
  const result = await cloudinary.uploader.upload(filePath, {
    folder: cloudFolder,
    public_id: publicId,
    resource_type: resourceType,
    overwrite: true,
  });
  return getOptimizedUrl(result.secure_url);
}

async function main() {
  console.log("=== 1. Connecting to MongoDB ===");
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing in .env!");
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✓ MongoDB connected successfully.\n");

  // Load existing map if any
  let assetMap = {};
  if (fs.existsSync(CLOUDINARY_MAP_PATH)) {
    try {
      assetMap = JSON.parse(fs.readFileSync(CLOUDINARY_MAP_PATH, "utf-8"));
    } catch (_) {}
  }

  // 1. Upload client/public/story files
  console.log("=== 2. Uploading Story Backgrounds & Videos to Cloudinary ===");
  const storyFiles = fs.readdirSync(PUBLIC_STORY_DIR);
  console.log(`Found ${storyFiles.length} files in ${PUBLIC_STORY_DIR}`);

  let uploadedStoryCount = 0;
  for (let i = 0; i < storyFiles.length; i++) {
    const file = storyFiles[i];
    const ext = path.extname(file).toLowerCase();
    const isImage = IMAGE_EXTS.has(ext);
    const isVideo = VIDEO_EXTS.has(ext);

    if (!isImage && !isVideo) continue;

    // Check if already uploaded
    if (assetMap[file]) {
      continue;
    }

    const filePath = path.join(PUBLIC_STORY_DIR, file);
    const cleanName = path.basename(file, ext).replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_");
    const resourceType = isVideo ? "video" : "image";

    try {
      console.log(`[${i + 1}/${storyFiles.length}] Uploading (${resourceType}): ${file}...`);
      const url = await uploadFile(filePath, "hopeless_opus/story", cleanName, resourceType);
      assetMap[file] = url;
      uploadedStoryCount++;
      console.log(`  ✓ ${url}`);

      // Save map incrementally
      fs.writeFileSync(CLOUDINARY_MAP_PATH, JSON.stringify(assetMap, null, 2));
    } catch (err) {
      console.error(`  ✗ Error uploading ${file}:`, err.message);
    }
  }
  console.log(`Story files upload complete. Newly uploaded: ${uploadedStoryCount}\n`);

  // 2. Upload client/src/assets files
  console.log("=== 3. Uploading Minigame Assets to Cloudinary ===");
  const srcAssets = getFilesRecursively(SRC_ASSETS_DIR);
  console.log(`Found ${srcAssets.length} files in ${SRC_ASSETS_DIR}`);

  let uploadedSrcCount = 0;
  for (let i = 0; i < srcAssets.length; i++) {
    const filePath = srcAssets[i];
    const ext = path.extname(filePath).toLowerCase();
    const isImage = IMAGE_EXTS.has(ext);
    const isVideo = VIDEO_EXTS.has(ext);

    if (!isImage && !isVideo) continue;

    const relPath = path.relative(SRC_ASSETS_DIR, filePath).replace(/\\/g, "/");
    const mapKey = `assets/${relPath}`;

    if (assetMap[mapKey]) {
      continue;
    }

    const cleanFolder = path.dirname(relPath).replace(/[^a-zA-Z0-9_-]/g, "_");
    const cleanName = path.basename(filePath, ext).replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_");
    const cloudFolder = `hopeless_opus/assets/${cleanFolder}`;
    const resourceType = isVideo ? "video" : "image";

    try {
      console.log(`[${i + 1}/${srcAssets.length}] Uploading minigame asset: ${relPath}...`);
      const url = await uploadFile(filePath, cloudFolder, cleanName, resourceType);
      assetMap[mapKey] = url;
      uploadedSrcCount++;
      console.log(`  ✓ ${url}`);

      fs.writeFileSync(CLOUDINARY_MAP_PATH, JSON.stringify(assetMap, null, 2));
    } catch (err) {
      console.error(`  ✗ Error uploading ${relPath}:`, err.message);
    }
  }
  console.log(`Minigame assets upload complete. Newly uploaded: ${uploadedSrcCount}\n`);

  // 3. Update storyAssetMap.json
  console.log("=== 4. Updating storyAssetMap.json ===");
  let storyAssetMap = {};
  if (fs.existsSync(STORY_ASSET_MAP_PATH)) {
    storyAssetMap = JSON.parse(fs.readFileSync(STORY_ASSET_MAP_PATH, "utf-8"));
  }

  let mappedAssetCount = 0;
  for (const [storyID, oldPath] of Object.entries(storyAssetMap)) {
    const filename = oldPath.replace(/^\/?(story\/)?/, "");
    if (assetMap[filename]) {
      storyAssetMap[storyID] = assetMap[filename];
      mappedAssetCount++;
    }
  }
  fs.writeFileSync(STORY_ASSET_MAP_PATH, JSON.stringify(storyAssetMap, null, 2));
  console.log(`✓ Updated ${mappedAssetCount} node mappings in storyAssetMap.json\n`);

  // 4. Update MongoDB Story collection
  console.log("=== 5. Updating MongoDB Story collection with Cloudinary URLs ===");
  let mongoUpdatedCount = 0;
  for (const [storyID, cloudUrl] of Object.entries(storyAssetMap)) {
    if (cloudUrl && cloudUrl.startsWith("http")) {
      const res = await Story.updateOne(
        { storyID },
        { $set: { backgroundImg: cloudUrl } }
      );
      if (res.matchedCount > 0) {
        mongoUpdatedCount++;
      }
    }
  }
  console.log(`✓ Updated ${mongoUpdatedCount} Story documents in MongoDB!\n`);

  // 5. Update local storyreal.json fallback
  console.log("=== 6. Updating server/story/storyreal.json ===");
  if (fs.existsSync(STORY_JSON_PATH)) {
    const localStories = JSON.parse(fs.readFileSync(STORY_JSON_PATH, "utf-8"));
    let localUpdatedCount = 0;
    for (const node of localStories) {
      if (storyAssetMap[node.storyID]) {
        node.backgroundImg = storyAssetMap[node.storyID];
        localUpdatedCount++;
      }
    }
    fs.writeFileSync(STORY_JSON_PATH, JSON.stringify(localStories, null, 2));
    console.log(`✓ Updated ${localUpdatedCount} nodes in storyreal.json!\n`);
  }

  console.log("==================================================");
  console.log("🎉 ALL ASSETS SUCCESSFULLY MIGRATED TO CLOUDINARY!");
  console.log(`- Uploaded story files: ${uploadedStoryCount}`);
  console.log(`- Uploaded minigame assets: ${uploadedSrcCount}`);
  console.log(`- Updated MongoDB documents: ${mongoUpdatedCount}`);
  console.log("==================================================");

  process.exit(0);
}

main().catch((err) => {
  console.error("Migration fatal error:", err);
  process.exit(1);
});
