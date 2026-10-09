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
const STORY_REAL_PATH = path.resolve(__dirname, "../story/storyreal.json");
const STORY_PHASE3_PATH = path.resolve(__dirname, "../story/storyphase3.json");

const EXCLUDED_PATHS = new Set([
  "error404",
  "loading",
  "homefinal.mp4",
  "bahubali_epic.mp3",
]);

const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const VIDEO_EXTS = new Set([".mp4", ".mov", ".webm"]);
const AUDIO_EXTS = new Set([".mp3", ".mpeg", ".wav"]);

function getOptimizedUrl(secureUrl, isImage) {
  if (!secureUrl) return secureUrl;
  if (isImage) {
    return secureUrl.replace("/upload/", "/upload/f_auto,q_auto/");
  }
  return secureUrl;
}

function getAllFiles(dir, list = []) {
  if (!fs.existsSync(dir)) return list;
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      getAllFiles(full, list);
    } else {
      list.push(full);
    }
  }
  return list;
}

async function uploadFileWithRetry(filePath, cloudFolder, publicId, resourceType, isImage, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await cloudinary.uploader.upload(filePath, {
        folder: cloudFolder,
        public_id: publicId,
        resource_type: resourceType,
        overwrite: true,
      });
      return getOptimizedUrl(result.secure_url, isImage);
    } catch (err) {
      console.warn(`    [Attempt ${attempt}/${maxRetries} failed: ${err.message}]`);
      if (attempt === maxRetries) throw err;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

async function main() {
  console.log("=== 1. Checking Cloudinary Connection ===");
  const ping = await cloudinary.api.ping();
  console.log("✓ Cloudinary Connected successfully:", ping.status);

  let assetMap = {};
  if (fs.existsSync(CLOUDINARY_MAP_PATH)) {
    assetMap = JSON.parse(fs.readFileSync(CLOUDINARY_MAP_PATH, "utf-8"));
  }

  let storyAssetMap = {};
  if (fs.existsSync(STORY_ASSET_MAP_PATH)) {
    storyAssetMap = JSON.parse(fs.readFileSync(STORY_ASSET_MAP_PATH, "utf-8"));
  }

  // Collect candidate files
  const allFiles = getAllFiles(SRC_ASSETS_DIR);
  const uploadCandidates = [];

  for (const fullPath of allFiles) {
    const relPath = path.relative(SRC_ASSETS_DIR, fullPath).replace(/\\/g, "/");
    const ext = path.extname(fullPath).toLowerCase();

    // Check exclusion
    if (
      EXCLUDED_PATHS.has(relPath) ||
      [...EXCLUDED_PATHS].some((ex) => relPath.startsWith(ex + "/"))
    ) {
      continue;
    }

    if (ext === ".md" || ext === ".txt") continue;

    const isImage = IMAGE_EXTS.has(ext);
    const isVideo = VIDEO_EXTS.has(ext);
    const isAudio = AUDIO_EXTS.has(ext);

    if (!isImage && !isVideo && !isAudio) continue;

    const resourceType = isVideo ? "video" : isAudio ? "video" : "image";

    // Determine Cloudinary folder and public_id
    let cloudFolder = "hopeless_opus/assets";
    const parts = relPath.split("/");

    if (parts.length === 1) {
      cloudFolder = "hopeless_opus/assets/_";
    } else if (parts[0] === "phase1") {
      cloudFolder = "hopeless_opus/assets/phase1/restricted_section";
    } else if (parts[0] === "phase3") {
      if (relPath.includes("/mg14/")) {
        cloudFolder = "hopeless_opus/assets/phase3/mg14";
      } else if (relPath.includes("/mg15/")) {
        cloudFolder = "hopeless_opus/assets/phase3/mg15";
      } else if (relPath.includes("/mg16/")) {
        cloudFolder = "hopeless_opus/assets/phase3/mg16";
      } else {
        cloudFolder = "hopeless_opus/assets/phase3/story";
      }
    } else {
      const sub = path.dirname(relPath).replace(/[^a-zA-Z0-9_\-\/]/g, "_");
      cloudFolder = `hopeless_opus/assets/${sub}`;
    }

    const baseName = path.basename(fullPath, ext);
    const cleanPublicId = baseName.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_");

    uploadCandidates.push({
      fullPath,
      relPath,
      baseName: path.basename(fullPath),
      cleanPublicId,
      cloudFolder,
      resourceType,
      isImage,
    });
  }

  console.log(`\nFound ${uploadCandidates.length} candidate files to process.`);

  // Upload candidates
  let newlyUploaded = 0;
  let alreadyPresent = 0;

  for (let i = 0; i < uploadCandidates.length; i++) {
    const item = uploadCandidates[i];
    const assetKey = `assets/${item.relPath}`;

    // Check if already in assetMap
    if (assetMap[assetKey]) {
      alreadyPresent++;
      // Ensure all convenient alternate keys are present
      registerAliases(assetMap, item, assetMap[assetKey]);
      continue;
    }

    try {
      console.log(
        `[${i + 1}/${uploadCandidates.length}] Uploading (${item.resourceType}): ${item.relPath}...`
      );
      const url = await uploadFileWithRetry(
        item.fullPath,
        item.cloudFolder,
        item.cleanPublicId,
        item.resourceType,
        item.isImage
      );

      registerAliases(assetMap, item, url);
      newlyUploaded++;
      console.log(`    ✓ Done -> ${url}`);

      // Periodically persist map
      if (newlyUploaded % 5 === 0) {
        fs.writeFileSync(CLOUDINARY_MAP_PATH, JSON.stringify(assetMap, null, 2));
      }
    } catch (err) {
      console.error(`    ✗ Error uploading ${item.relPath}:`, err.message);
    }
  }

  fs.writeFileSync(CLOUDINARY_MAP_PATH, JSON.stringify(assetMap, null, 2));
  console.log(
    `\nUpload Phase Complete: ${newlyUploaded} newly uploaded, ${alreadyPresent} already mapped.`
  );
  console.log(`Total keys in cloudinaryAssetMap.json: ${Object.keys(assetMap).length}`);

  // === 3. Map Phase 1 Restricted Section Images into storyreal.json ===
  console.log("\n=== 3. Mapping Phase 1 Restricted Section Images ===");
  if (fs.existsSync(STORY_REAL_PATH)) {
    const storyReal = JSON.parse(fs.readFileSync(STORY_REAL_PATH, "utf-8"));
    const p1Map = {
      "6a.png": ["1102a", "1103a"],
      "6b&6d.png": ["1401b", "1402b", "1001d", "1002d", "1003d"],
      "6c1.png": ["1401c", "1402c", "1403c", "1404c"],
      "6c2.png": ["15c", "1601c", "1602c", "1603c"],
      "6e2.png": ["1201e", "1202e"],
      "6f.png": ["1201f"],
    };

    let p1Updated = 0;
    for (const [imgName, nodeIds] of Object.entries(p1Map)) {
      const url = assetMap[imgName] || assetMap[`phase1/${imgName}`] || assetMap[`assets/phase1/${imgName}`];
      if (!url) {
        console.warn(`  Warning: URL for ${imgName} not found in assetMap!`);
        continue;
      }
      for (const id of nodeIds) {
        const node = storyReal.find((n) => n.storyID === id);
        if (node) {
          node.backgroundImg = url;
          storyAssetMap[id] = url;
          p1Updated++;
        }
      }
      console.log(`  ✓ Mapped ${imgName} -> nodes [${nodeIds.join(", ")}]`);
    }

    fs.writeFileSync(STORY_REAL_PATH, JSON.stringify(storyReal, null, 2));
    console.log(`✓ Updated ${p1Updated} nodes in storyreal.json.`);
  }

  // === 4. Map Phase 3 Background Images into storyphase3.json ===
  console.log("\n=== 4. Mapping Phase 3 Story Background Images ===");
  if (fs.existsSync(STORY_PHASE3_PATH)) {
    const storyPhase3 = JSON.parse(fs.readFileSync(STORY_PHASE3_PATH, "utf-8"));

    const p3Map = {
      "3_1": "1.png",
      "3_2": "2.png",
      "3_4": "4.png",
      "3_5": "5.png",
      "3_6": "6.png",
      "3_7": "7.png",
      "3_8": "8.png",
      "3_9": "9.png",
      "3_10": "10.png",
      "3_11": "11.png",
      "3_15": "15.png",
      "3_16": "16.png",
      "3_17": "17.png",
      "3_18A": "18A.png",
      "3_18B": "18B.png",
      "3_19A": "19A.png",
      "3_19B": "19B.png",
      "3_20": "20.png",
      "3_21": "21.png",
      "3_22A": "22A.png",
      "3_22B": "22B.png",
      "3_23": "23.png",
      "3_24": "24.png",
      "3_25": "25.png",
      "3_26": "26.png",
      "3_27": "27.png",
      "3_28": "28.png",
      "3_29": "29.png",
      "3_30": "30.png",
    };

    let p3Updated = 0;
    for (const [nodeId, imgFileName] of Object.entries(p3Map)) {
      // Find URL from assetMap
      const url =
        assetMap[`phase3/story/${imgFileName}`] ||
        assetMap[`phase3/${imgFileName}`] ||
        assetMap[`${nodeId}.png`] ||
        findUrlByBaseName(assetMap, imgFileName);

      if (!url) {
        console.warn(`  Warning: URL for Phase 3 image ${imgFileName} (${nodeId}) not found!`);
        continue;
      }

      const node = storyPhase3.find((n) => n.storyID === nodeId);
      if (node) {
        node.backgroundImg = url;
        storyAssetMap[nodeId] = url;
        p3Updated++;
        console.log(`  ✓ Mapped ${nodeId} (${imgFileName}) -> ${url}`);
      }
    }

    fs.writeFileSync(STORY_PHASE3_PATH, JSON.stringify(storyPhase3, null, 2));
    console.log(`✓ Updated ${p3Updated} nodes in storyphase3.json.`);
  }

  // Save storyAssetMap
  fs.writeFileSync(STORY_ASSET_MAP_PATH, JSON.stringify(storyAssetMap, null, 2));
  console.log(`✓ Updated storyAssetMap.json (${Object.keys(storyAssetMap).length} total keys).`);

  console.log("\n========================================================");
  console.log("🎉 ALL ASSETS UPLOADED AND MAPPED SUCCESSFULLY!");
  console.log("========================================================");
}

function registerAliases(assetMap, item, url) {
  // 1. Full relative path key
  assetMap[`assets/${item.relPath}`] = url;
  assetMap[item.relPath] = url;

  // 2. Basename key (e.g. "6a.png", "MG_11_compass.png")
  if (!assetMap[item.baseName]) {
    assetMap[item.baseName] = url;
  }

  // 3. Normalized path without Google Drive random prefixes
  // e.g. "phase1/restricted section library/6a.png"
  const normalizedRel = item.relPath
    .replace(/-20261009T\d+Z-\d+-\d+/g, "")
    .replace(/\\/g, "/");

  assetMap[`assets/${normalizedRel}`] = url;
  assetMap[normalizedRel] = url;

  // 4. Clean category alias
  const parts = normalizedRel.split("/");
  if (parts.length >= 2) {
    const category = parts[0]; // e.g. "phase3", "phase1", "M11"
    const fileName = parts[parts.length - 1];
    assetMap[`${category}/${fileName}`] = url;

    // Subfolder aliases e.g. "phase3/mg14/background.png"
    if (normalizedRel.includes("/mg14/")) {
      assetMap[`phase3/mg14/${fileName}`] = url;
      assetMap[`mg14/${fileName}`] = url;
    } else if (normalizedRel.includes("/mg15/")) {
      assetMap[`phase3/mg15/${fileName}`] = url;
      assetMap[`mg15/${fileName}`] = url;
    } else if (normalizedRel.includes("/mg16/")) {
      assetMap[`phase3/mg16/${fileName}`] = url;
      assetMap[`mg16/${fileName}`] = url;
    } else if (category === "phase3") {
      assetMap[`phase3/story/${fileName}`] = url;
    }
  }
}

function findUrlByBaseName(assetMap, baseName) {
  for (const [key, val] of Object.entries(assetMap)) {
    if (key.endsWith(`/${baseName}`) || key === baseName) {
      return val;
    }
  }
  return null;
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
