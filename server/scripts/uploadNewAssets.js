import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cloudinary from "../config/cloudinary.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SRC_ASSETS_DIR = path.resolve(__dirname, "../../client/src/assets");
const CLOUDINARY_MAP_PATH = path.resolve(__dirname, "../../client/src/story/cloudinaryAssetMap.json");

const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const VIDEO_EXTS = new Set([".mp4", ".webm"]);

function getOptimizedUrl(secureUrl) {
  if (!secureUrl) return secureUrl;
  return secureUrl.replace("/upload/", "/upload/f_auto,q_auto/");
}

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
  console.log("=== Testing Cloudinary Connection ===");
  const ping = await cloudinary.api.ping();
  console.log("✓ Cloudinary Connected:", ping);

  let assetMap = {};
  if (fs.existsSync(CLOUDINARY_MAP_PATH)) {
    try {
      assetMap = JSON.parse(fs.readFileSync(CLOUDINARY_MAP_PATH, "utf-8"));
    } catch (e) {
      console.error("Error reading cloudinaryAssetMap:", e);
    }
  }

  // Target all asset subdirectories dynamically for 100% Cloudinary migration
  const targetFolders = fs.readdirSync(SRC_ASSETS_DIR).filter(item => {
    return fs.statSync(path.join(SRC_ASSETS_DIR, item)).isDirectory();
  });
  console.log(`Found target folders:`, targetFolders);
  
  let totalUploaded = 0;


  for (const folder of targetFolders) {
    const folderPath = path.join(SRC_ASSETS_DIR, folder);
    if (!fs.existsSync(folderPath)) {
      console.log(`Folder not found: ${folderPath}`);
      continue;
    }
    const files = getFilesRecursively(folderPath);
    console.log(`\n=== Processing ${folder} (${files.length} files) ===`);

    for (let i = 0; i < files.length; i++) {
      const filePath = files[i];
      const ext = path.extname(filePath).toLowerCase();
      const isImage = IMAGE_EXTS.has(ext);
      const isVideo = VIDEO_EXTS.has(ext);

      if (!isImage && !isVideo) continue;

      const relPath = path.relative(SRC_ASSETS_DIR, filePath).replace(/\\/g, "/");
      const mapKey = `assets/${relPath}`;

      if (assetMap[mapKey]) {
        console.log(`  [Skip - already uploaded] ${mapKey}`);
        continue;
      }

      const cleanFolder = path.dirname(relPath).replace(/[^a-zA-Z0-9_-]/g, "_");
      const cleanName = path.basename(filePath, ext).replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_");
      const cloudFolder = `hopeless_opus/assets/${cleanFolder}`;
      const resourceType = isVideo ? "video" : "image";

      try {
        console.log(`  Uploading [${i + 1}/${files.length}] (${resourceType}): ${relPath}...`);
        const url = await uploadFile(filePath, cloudFolder, cleanName, resourceType);
        assetMap[mapKey] = url;
        totalUploaded++;
        console.log(`    ✓ ${url}`);

        fs.writeFileSync(CLOUDINARY_MAP_PATH, JSON.stringify(assetMap, null, 2));
      } catch (err) {
        console.error(`    ✗ Error uploading ${relPath}:`, err.message);
      }
    }
  }

  console.log(`\n========================================`);
  console.log(`Upload completed! Total newly uploaded: ${totalUploaded}`);
  console.log(`Total items in cloudinaryAssetMap.json: ${Object.keys(assetMap).length}`);
}

main().catch(console.error);
