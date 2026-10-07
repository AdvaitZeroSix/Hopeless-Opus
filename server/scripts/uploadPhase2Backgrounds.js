import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cloudinary from "../config/cloudinary.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_DIR = path.resolve(
  __dirname,
  "../../client/src/assets/phase2/phase 2-20261006T143026Z-1-001/phase 2"
);

const CLOUD_FOLDER = "hopeless_opus/story/phase2";
const PROGRESS_MAP_FILE = path.resolve(__dirname, "phase2CloudinaryUploadMap.json");
const STORY_PHASE2_FILE = path.resolve(__dirname, "../story/storyphase2.json");
const STORY_ASSET_MAP_FILE = path.resolve(
  __dirname,
  "../../client/src/story/storyAssetMap.json"
);

const SCENE_DIRS = [
  path.join(BASE_DIR, "aparajaya", "Knowledge Branch"),
  path.join(BASE_DIR, "jaswanth"),
  path.join(BASE_DIR, "malishka"),
  path.join(BASE_DIR, "trisha"),
];

function getOptimizedUrl(secureUrl) {
  if (!secureUrl) return secureUrl;
  return secureUrl.replace("/upload/", "/upload/f_auto,q_auto/");
}

// 1. Rename files on disk with "2_" prefix
function renameFilesOnDisk() {
  console.log("=== STEP 1: Renaming scene image files with '2_' prefix ===");
  const renamedList = [];

  for (const dir of SCENE_DIRS) {
    if (!fs.existsSync(dir)) {
      console.warn(`Directory not found: ${dir}`);
      continue;
    }

    const files = fs.readdirSync(dir);
    for (const f of files) {
      const fullPath = path.join(dir, f);
      if (fs.statSync(fullPath).isDirectory()) continue;
      if (!/\.(png|jpg|jpeg|webp)$/i.test(f)) continue;

      if (!f.startsWith("2_")) {
        const newName = "2_" + f;
        const newFullPath = path.join(dir, newName);
        fs.renameSync(fullPath, newFullPath);
        renamedList.push({ dir, oldName: f, newName, path: newFullPath });
        console.log(`  Renamed: ${f} -> ${newName}`);
      } else {
        renamedList.push({ dir, oldName: f, newName: f, path: fullPath });
      }
    }
  }

  console.log(`✓ Processed ${renamedList.length} scene image files on disk.\n`);
  return renamedList;
}

// 2. Upload to Cloudinary
async function uploadToCloudinary(fileList) {
  console.log("=== STEP 2: Uploading images to Cloudinary (${CLOUD_FOLDER}) ===");

  let progressMap = {};
  if (fs.existsSync(PROGRESS_MAP_FILE)) {
    try {
      progressMap = JSON.parse(fs.readFileSync(PROGRESS_MAP_FILE, "utf-8"));
    } catch (_) {}
  }

  let uploadedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < fileList.length; i++) {
    const item = fileList[i];
    const fileName = item.newName;
    const ext = path.extname(fileName);

    if (progressMap[fileName]) {
      skippedCount++;
      continue;
    }

    const cleanPublicId = path
      .basename(fileName, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_");

    console.log(`[${i + 1}/${fileList.length}] Uploading: ${fileName}...`);
    try {
      const res = await cloudinary.uploader.upload(item.path, {
        folder: CLOUD_FOLDER,
        public_id: cleanPublicId,
        resource_type: "image",
        overwrite: true,
      });

      const optimized = getOptimizedUrl(res.secure_url);
      progressMap[fileName] = optimized;
      uploadedCount++;
      console.log(`  ✓ Uploaded -> ${optimized}`);

      // Save progress incrementally
      fs.writeFileSync(PROGRESS_MAP_FILE, JSON.stringify(progressMap, null, 2));
    } catch (err) {
      console.error(`  ✗ Error uploading ${fileName}:`, err.message);
    }
  }

  console.log(`\n✓ Upload summary: ${uploadedCount} new, ${skippedCount} previously cached.\n`);
  return progressMap;
}

// 3. Story Node to Image Filename Mapping Table
const STORY_NODE_MAPPING = {
  // Chapter 1000s (Malishka)
  "2_1001": "2_1001ab.png",
  "2_1001a": "2_1001ab.png",
  "2_1001b": "2_1001ab.png",
  "2_1001c": "2_1001c.png",
  "2_MG8": null,
  "2_1002a": "2_1002a(MG8).png",
  "2_1002b": "2_1002b(MG8).png",
  "2_1002c": "2_1002c(MG8).png",
  "2_1002d": "2_1002d(MG8).png",
  "2_1002e": "2_1002e(MG8).png",
  "2_1003f": null,
  "2_1003a": null,
  "2_1003g": null,
  "2_1003b": null,
  "2_1003c": null,
  "2_1003d": null,
  "2_1003e": null,
  "2_1004a": "2_1004ab.png",
  "2_1004b": "2_1004ab.png",
  "2_1004c": "2_1004c.png",
  "2_1006": "2_1006 SCENE.png",
  "2_1005a": "2_1005a.png",
  "2_1005b": "2_1005bc.png",
  "2_1005c": "2_1005bc.png",
  "2_1005d": "2_1005d.png",
  "2_1005e": "2_1005d.png",
  "2_MG9A": null,
  "2_1007a": "2_1007abc(MG9).png",
  "2_1007b": "2_1007abc(MG9).png",
  "2_1007c": "2_1007abc(MG9).png",
  "2_MG9B": null,
  "2_1007d": "2_1007d.png",
  "2_1007e": "2_1007e.png",
  "2_1007f": "2_1007e.png",
  "2_1009a": "2_1009(MG9B).png",
  "2_1009b": "2_1009(MG9B).png",
  "2_1009c": "2_1009(MG9B).png",
  "2_MG9C": null,
  "2_1010a": "2_1010.png",
  "2_1010b": "2_1010.png",
  "2_1010c": "2_1010.png",
  "2_1011a": "2_1011a(MG9C).png",
  "2_1011b": "2_1011bc(MG9C).png",
  "2_1011c": "2_1011bc(MG9C).png",
  "2_1011d": "2_1011bc(MG9C).png",
  "2_1011e": "2_1011bc(MG9C).png",
  "2_1011f": "2_1011bc(MG9C).png",
  "2_1011g": "2_1011bc(MG9C).png",
  "2_1011h": "2_1011bc(MG9C).png",
  "2_1006a": "2_1006a.png",
  "2_1006b": "2_1006b.png",
  "2_1006c": "2_1006c.png",
  "2_1006d": "2_1006d.png",
  "2_MG9D": null,
  "2_1008a": "2_1008a(MG9D).png",
  "2_1008b": "2_1008b(MG9D).png",
  "2_1008c": "2_1008c(MG9D).png",
  "2_MG9E": null,
  "2_1012a": "2_1012a.png",
  "2_1012b": "2_1012b.png",
  "2_1012c": "2_1012cd.png",
  "2_1012d": "2_1012cd.png",
  "2_1012e": "2_1012ef.png",
  "2_1012f": "2_1012ef.png",
  "2_MG9F": null,
  "2_1013a": "2_1013a.png",
  "2_1013b": "2_1013b.png",
  "2_1013c": "2_1013c.png",
  "2_1013d": "2_1013d.png",
  "2_1013e": "2_1013e.png",
  "2_1013f": "2_1013f.png",
  "2_1013g": "2_1013g.png",
  "2_1013h": "2_1013g.png",
  "2_1013i": "2_1013g.png",
  "2_1013j": "2_1013g.png",
  "2_1014a": null,
  "2_1014b": null,
  "2_1014c": null,
  "2_1014d": null,
  "2_1014e": null,

  // Branch 200 / 2000s (Jaswanth)
  "2_201": "2_201.png",
  "2_202": "2_202.png",
  "2_203": "2_203.png",
  "2_204": "2_204.png",
  "2_2001a": "2_2001a.png",
  "2_2001b": "2_2001b.png",
  "2_2002a": "2_2002a.png",
  "2_2002b": "2_2002b.png",
  "2_2003a": "2_2003a.png",
  "2_2003b": "2_2003b.png",
  "2_2004a": "2_2004a.png",
  "2_2004b": "2_2004b.png",
  "2_2005a": "2_2005a.png",
  "2_2005b": "2_2005b.png",
  "2_2006a": "2_2006a.png",
  "2_2007a": "2_2007a.png",
  "2_MG10": null,
  "2_2008a": "2_2008a.png",
  "2_2008b": "2_2008b.png",
  "2_2009b": "2_2009b.png",
  "2_2010a": "2_2010a.png",
  "2_2011a": "2_2011a.png",

  // Branch 3 (Knowledge Branch - Aparajaya)
  "2_3A": "2_3A.png",
  "2_3B": "2_3B.png",
  "2_3C": "2_3C.png",
  "2_3D_lib1": "2_3D_Lib1.png",
  "2_3D_lib2": "2_3D_Lib2.png",
  "2_3D_lib3": "2_3D_Lib3.png",
  "2_3D_lib4": "2_3D_Lib4.png",
  "2_3D_lib5": "2_3D_Lib5.png",
  "2_3D_alc1": "2_3D_Alc1.png",
  "2_3D_alc2": "2_3D_Alc2.png",
  "2_3D_alc3": "2_3D_Alc3.png",
  "2_3D_alc4": "2_3D_Alc4.png",
  "2_3D_alc5": "2_3D_Alc5.png",
  "2_3E": "2_3E.png",
  "2_3F": "2_3F.png",
  "2_MG11": null,
  "2_3G": "2_3G.png",
  "2_3G_2": "2_3G_2.png",

  // Branch 4 (Trisha)
  "2_4a": "2_4a.png",
  "2_4b": "2_4b1.png",
  "2_4c": "2_4c.png",
  "2_4d1": "2_4d1.png",
  "2_4d2": "2_4d2.png",
  "2_4d3": "2_4d3.png",
  "2_4e1": "2_4e1.png",
  "2_4e2": "2_4e2.png",
  "2_4e3": "2_4e3.png",
  "2_4e4": "2_4e4.png",
  "2_4f": "2_4f.png",
  "2_4g": "2_4g.png",
  "2_4h": "2_4h.png",
  "2_4i": "2_4i.png",
  "2_MG12": null,
  "2_4j": "2_4j.png",
  "2_4k1": "2_4k1.png",
  "2_4L": "2_4L.png",
  "2_4m": "2_4m.png",
  "2_4n": "2_4n.png",
};

// 4. Update storyphase2.json and storyAssetMap.json
function updateStoryAndAssetMaps(uploadMap) {
  console.log("=== STEP 3: Updating storyphase2.json and storyAssetMap.json ===");

  const storyPhase2 = JSON.parse(fs.readFileSync(STORY_PHASE2_FILE, "utf-8"));
  let storyAssetMap = {};
  if (fs.existsSync(STORY_ASSET_MAP_FILE)) {
    storyAssetMap = JSON.parse(fs.readFileSync(STORY_ASSET_MAP_FILE, "utf-8"));
  }

  let mappedCount = 0;
  let nullCount = 0;

  for (const node of storyPhase2) {
    const targetFile = STORY_NODE_MAPPING[node.storyID];
    if (targetFile) {
      const url = uploadMap[targetFile];
      if (url) {
        node.backgroundImg = url;
        storyAssetMap[node.storyID] = url;
        mappedCount++;
      } else {
        console.warn(`  Warning: URL not found for file ${targetFile} (node ${node.storyID})`);
      }
    } else {
      // Minigames and nodes without assets remain null
      node.backgroundImg = null;
      nullCount++;
    }
  }

  // Write updated files
  fs.writeFileSync(STORY_PHASE2_FILE, JSON.stringify(storyPhase2, null, 2));
  fs.writeFileSync(STORY_ASSET_MAP_FILE, JSON.stringify(storyAssetMap, null, 2));

  console.log(`✓ Updated storyphase2.json:`);
  console.log(`   - Nodes with background image: ${mappedCount}`);
  console.log(`   - Nodes with null background (minigames / pending): ${nullCount}`);
  console.log(`✓ Updated storyAssetMap.json: total keys = ${Object.keys(storyAssetMap).length}\n`);
}

async function main() {
  try {
    const fileList = renameFilesOnDisk();
    const uploadMap = await uploadToCloudinary(fileList);
    updateStoryAndAssetMaps(uploadMap);
    console.log("=== ALL PHASE 2 BACKGROUND TASKS COMPLETED SUCCESSFULLY! ===");
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  }
}

main();
