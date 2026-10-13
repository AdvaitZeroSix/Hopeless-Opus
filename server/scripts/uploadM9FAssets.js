import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET,
});

const ASSETS_DIR = path.resolve(__dirname, "../../client/src/assets/phase1");
const ASSET_MAP_PATH = path.resolve(__dirname, "../../client/src/story/cloudinaryAssetMap.json");

const M9F_FILE_MAPPING = [
  {
    localFile: "bluepot1.png",
    publicId: "bluepot1",
    mapKeys: ["assets/M9F/bluepot1.png", "M9F/bluepot1.png"],
  },
  {
    localFile: "bluepot2.png",
    publicId: "bluepot2",
    mapKeys: ["assets/M9F/bluepot2.png", "M9F/bluepot2.png"],
  },
  {
    localFile: "bluepot3_bottom.png",
    publicId: "bluepot3_bottom",
    mapKeys: [
      "assets/M9F/bluepot3_bottom.png",
      "assets/M9F/bluepot3.png",
      "M9F/bluepot3.png",
      "M9F/bluepot3_bottom.png",
    ],
  },
  {
    localFile: "redpot1.png",
    publicId: "redpot1",
    mapKeys: ["assets/M9F/redpot1.png", "M9F/redpot1.png"],
  },
  {
    localFile: "redpot2.png",
    publicId: "redpot2",
    mapKeys: ["assets/M9F/redpot2.png", "M9F/redpot2.png"],
  },
  {
    localFile: "redpot3_bottom.png",
    publicId: "redpot3_bottom",
    mapKeys: [
      "assets/M9F/redpot3_bottom.png",
      "assets/M9F/redpot3.png",
      "M9F/redpot3.png",
      "M9F/redpot3_bottom.png",
    ],
  },
  {
    localFile: "stick.png",
    publicId: "stick",
    mapKeys: [
      "assets/M9F/stick.png",
      "assets/M9F/sticks.png",
      "M9F/stick.png",
      "M9F/sticks.png",
    ],
  },
  {
    localFile: "hintsbutton-removebg-preview.png",
    publicId: "hintsbutton",
    mapKeys: ["assets/M9F/hintsbutton.png", "M9F/hintsbutton.png"],
  },
  {
    localFile: "moves_button_--_will_have_counter-removebg-preview.png",
    publicId: "movesbutton",
    mapKeys: ["assets/M9F/movesbutton.png", "M9F/movesbutton.png"],
  },
  {
    localFile: "resetbutton-removebg-preview.png",
    publicId: "resetbutton",
    mapKeys: ["assets/M9F/resetbutton.png", "M9F/resetbutton.png"],
  },
  {
    localFile: "rotatebutton-removebg-preview.png",
    publicId: "rotatebutton",
    mapKeys: ["assets/M9F/rotatebutton.png", "M9F/rotatebutton.png"],
  },
];

async function uploadAndReplaceM9F() {
  console.log("Loading asset map from:", ASSET_MAP_PATH);
  const assetMap = JSON.parse(fs.readFileSync(ASSET_MAP_PATH, "utf-8"));

  const results = [];

  for (const item of M9F_FILE_MAPPING) {
    const filePath = path.join(ASSETS_DIR, item.localFile);
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      continue;
    }

    console.log(`Uploading ${item.localFile} -> hopeless_opus/assets/M9F/${item.publicId} ...`);

    try {
      const uploadRes = await cloudinary.uploader.upload(filePath, {
        folder: "hopeless_opus/assets/M9F",
        public_id: item.publicId,
        overwrite: true,
        invalidate: true,
      });

      console.log(`  ✓ Success! URL: ${uploadRes.secure_url}`);

      // Update all corresponding map keys
      for (const key of item.mapKeys) {
        assetMap[key] = uploadRes.secure_url;
      }

      results.push({
        name: item.localFile,
        publicId: item.publicId,
        url: uploadRes.secure_url,
      });
    } catch (err) {
      console.error(`  ✗ Error uploading ${item.localFile}:`, err.message);
    }
  }

  fs.writeFileSync(ASSET_MAP_PATH, JSON.stringify(assetMap, null, 2), "utf-8");
  console.log("\nUpdated and saved cloudinaryAssetMap.json successfully!\n");
  console.log("=== SUMMARY OF NEW LINKS ===");
  console.log(JSON.stringify(results, null, 2));
}

uploadAndReplaceM9F().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
