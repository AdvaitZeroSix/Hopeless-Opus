import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cloudinary from "../config/cloudinary.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOCAL_ASSETS_DIR = path.resolve(__dirname, "../../client/public/story");
const OUTPUT_MAP_FILE = path.resolve(__dirname, "../../client/src/story/cloudinaryAssetMap.json");
const CLOUD_FOLDER = "hopeless_opus/story";

const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const VIDEO_EXTS = new Set([".mp4", ".webm"]);

async function uploadAssets() {
  if (!fs.existsSync(LOCAL_ASSETS_DIR)) {
    console.error(`Folder not found: ${LOCAL_ASSETS_DIR}`);
    return;
  }

  const files = fs.readdirSync(LOCAL_ASSETS_DIR);
  console.log(`Found ${files.length} total files in ${LOCAL_ASSETS_DIR}`);

  // Load existing map if partially uploaded
  let assetMap = {};
  if (fs.existsSync(OUTPUT_MAP_FILE)) {
    try {
      assetMap = JSON.parse(fs.readFileSync(OUTPUT_MAP_FILE, "utf-8"));
    } catch (_) {}
  }

  let uploadedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext = path.extname(file).toLowerCase();
    const isImage = IMAGE_EXTS.has(ext);
    const isVideo = VIDEO_EXTS.has(ext);

    if (!isImage && !isVideo) continue;

    // Skip if already in map
    if (assetMap[file]) {
      skippedCount++;
      continue;
    }

    const filePath = path.join(LOCAL_ASSETS_DIR, file);
    const cleanName = path
      .basename(file, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_");
    const resourceType = isVideo ? "video" : "image";

    try {
      console.log(`[${i + 1}/${files.length}] Uploading (${resourceType}): ${file}...`);

      const result = await cloudinary.uploader.upload(filePath, {
        folder: CLOUD_FOLDER,
        public_id: cleanName,
        resource_type: resourceType,
        overwrite: false,
      });

      assetMap[file] = result.secure_url;
      uploadedCount++;
      console.log(`  ✓ Done -> ${result.secure_url}`);

      // Save map after every upload so progress is preserved
      fs.writeFileSync(OUTPUT_MAP_FILE, JSON.stringify(assetMap, null, 2));
    } catch (err) {
      console.error(`  ✗ Error uploading ${file}:`, err.message);
    }
  }

  console.log(`\n========================================`);
  console.log(`Upload process finished!`);
  console.log(`Successfully uploaded: ${uploadedCount}`);
  console.log(`Skipped (already done): ${skippedCount}`);
  console.log(`Total URLs in map: ${Object.keys(assetMap).length}`);
  console.log(`Map saved at: ${OUTPUT_MAP_FILE}`);
  console.log(`========================================\n`);
}

uploadAssets();
