import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import cloudinary from "../config/cloudinary.js";

const SRC_ASSETS_DIR = path.resolve(__dirname, "../../client/src/assets");
const CLOUDINARY_MAP_PATH = path.resolve(__dirname, "../../client/src/story/cloudinaryAssetMap.json");
const STORY_ASSET_MAP_PATH = path.resolve(__dirname, "../../client/src/story/storyAssetMap.json");
const STORY_PHASE2_PATH = path.resolve(__dirname, "../story/storyphase2.json");

function getOptimizedUrl(secureUrl) {
  if (!secureUrl) return secureUrl;
  return secureUrl.replace("/upload/", "/upload/f_auto,q_auto/");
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
  console.log("=== 1. Checking Cloudinary Connection ===");
  const ping = await cloudinary.api.ping();
  console.log("✓ Cloudinary Connected successfully:", ping.status);

  let assetMap = {};
  if (fs.existsSync(CLOUDINARY_MAP_PATH)) {
    assetMap = JSON.parse(fs.readFileSync(CLOUDINARY_MAP_PATH, "utf-8"));
  }

  // 1. Files to upload
  const filesToUpload = [
    // Top-level assets
    {
      filePath: path.join(SRC_ASSETS_DIR, "loginbutton.png"),
      cloudFolder: "hopeless_opus/assets/_",
      publicId: "loginbutton",
      resourceType: "image",
      keys: ["assets/loginbutton.png", "loginbutton.png"],
    },
    {
      filePath: path.join(SRC_ASSETS_DIR, "homefinal.mp4"),
      cloudFolder: "hopeless_opus/assets/_",
      publicId: "homefinal",
      resourceType: "video",
      keys: ["assets/homefinal.mp4", "homefinal.mp4"],
    },
    {
      filePath: path.join(SRC_ASSETS_DIR, "homevideo1.mp4"),
      cloudFolder: "hopeless_opus/assets/_",
      publicId: "homevideo1",
      resourceType: "video",
      keys: ["assets/homevideo1.mp4", "homevideo1.mp4"],
    },
    // M1A background
    {
      filePath: path.join(SRC_ASSETS_DIR, "M1A/M1A_bg.jpg"),
      cloudFolder: "hopeless_opus/assets/M1A",
      publicId: "M1A_bg",
      resourceType: "image",
      keys: ["assets/M1A/M1A_bg.jpg", "M1A/M1A_bg.jpg"],
    },
    // M1b fixed image
    {
      filePath: path.join(SRC_ASSETS_DIR, "M1b/MG_1B_3_fixed.jpeg"),
      cloudFolder: "hopeless_opus/assets/M1b",
      publicId: "MG_1B_3_fixed",
      resourceType: "image",
      keys: ["assets/M1b/MG_1B_3_fixed.jpeg", "M1b/MG_1B_3_fixed.jpeg"],
    },
    // M12 maze image
    {
      filePath: path.join(SRC_ASSETS_DIR, "M12/m12_maze.jpeg"),
      cloudFolder: "hopeless_opus/assets/M12",
      publicId: "m12_maze",
      resourceType: "image",
      keys: ["assets/M12/m12_maze.jpeg", "M12/m12_maze.jpeg"],
    },
  ];

  // M13 assets in client/src/assets/M13/assets/
  const m13Dir = path.join(SRC_ASSETS_DIR, "M13/assets");
  if (fs.existsSync(m13Dir)) {
    const m13Files = fs.readdirSync(m13Dir);
    for (const file of m13Files) {
      const ext = path.extname(file).toLowerCase();
      if (![".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext)) continue;
      const cleanName = path.basename(file, ext).replace(/[^a-zA-Z0-9_-]/g, "_");
      filesToUpload.push({
        filePath: path.join(m13Dir, file),
        cloudFolder: "hopeless_opus/assets/M13",
        publicId: cleanName,
        resourceType: "image",
        keys: [
          `assets/M13/assets/${file}`,
          `assets/M13/${file}`,
          `M13/${file}`,
          file,
        ],
      });
    }
  }

  console.log(`\n=== 2. Uploading ${filesToUpload.length} Remaining Assets ===`);
  let uploadedCount = 0;
  for (let i = 0; i < filesToUpload.length; i++) {
    const item = filesToUpload[i];
    if (!fs.existsSync(item.filePath)) {
      console.warn(`File not found: ${item.filePath}`);
      continue;
    }

    const firstKey = item.keys[0];
    if (assetMap[firstKey]) {
      console.log(`[${i + 1}/${filesToUpload.length}] Already uploaded: ${firstKey}`);
      // Ensure all alternate alias keys are set
      item.keys.forEach((k) => {
        if (!assetMap[k]) assetMap[k] = assetMap[firstKey];
      });
      continue;
    }

    try {
      console.log(`[${i + 1}/${filesToUpload.length}] Uploading (${item.resourceType}): ${path.basename(item.filePath)}...`);
      const url = await uploadFile(item.filePath, item.cloudFolder, item.publicId, item.resourceType);
      item.keys.forEach((k) => {
        assetMap[k] = url;
      });
      uploadedCount++;
      console.log(`  ✓ Done -> ${url}`);

      // Save map after each upload
      fs.writeFileSync(CLOUDINARY_MAP_PATH, JSON.stringify(assetMap, null, 2));
    } catch (err) {
      console.error(`  ✗ Error uploading ${item.filePath}:`, err.message);
    }
  }

  // Also ensure ho_logo is mapped under all alias variations
  if (assetMap["assets/ho_logo.png"]) {
    assetMap["ho_logo.png"] = assetMap["assets/ho_logo.png"];
    assetMap["assets/_/ho_logo.png"] = assetMap["assets/ho_logo.png"];
  }

  fs.writeFileSync(CLOUDINARY_MAP_PATH, JSON.stringify(assetMap, null, 2));
  console.log(`\n✓ cloudinaryAssetMap.json updated with ${Object.keys(assetMap).length} total keys.`);

  // 3. Map unmapped phase 2 nodes
  console.log("\n=== 3. Mapping Node 2_4m and Phase 2 Assets ===");
  const phase2UploadMap = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, "phase2CloudinaryUploadMap.json"), "utf-8")
  );

  let storyAssetMap = {};
  if (fs.existsSync(STORY_ASSET_MAP_PATH)) {
    storyAssetMap = JSON.parse(fs.readFileSync(STORY_ASSET_MAP_PATH, "utf-8"));
  }

  const storyPhase2 = JSON.parse(fs.readFileSync(STORY_PHASE2_PATH, "utf-8"));

  // Specifically map 2_4m
  const url2_4m = phase2UploadMap["2_4m.png"];
  if (url2_4m) {
    const node2_4m = storyPhase2.find((n) => n.storyID === "2_4m");
    if (node2_4m) {
      node2_4m.backgroundImg = url2_4m;
      storyAssetMap["2_4m"] = url2_4m;
      console.log(`✓ Mapped node 2_4m -> ${url2_4m}`);
    }
  }

  fs.writeFileSync(STORY_PHASE2_PATH, JSON.stringify(storyPhase2, null, 2));
  fs.writeFileSync(STORY_ASSET_MAP_PATH, JSON.stringify(storyAssetMap, null, 2));
  console.log(`✓ storyphase2.json and storyAssetMap.json updated.`);

  console.log("\n=== ALL REMAINING ASSETS UPLOADED AND MAPPED! ===");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
