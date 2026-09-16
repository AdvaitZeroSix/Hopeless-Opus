import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Story from "../models/storySchema.js";
import User from "../models/user.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to load local story json as fast fallback
const getLocalStoryJson = () => {
  try {
    const jsonPath = path.join(__dirname, "../story/storyreal.json");
    if (fs.existsSync(jsonPath)) {
      return JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
    }
  } catch (err) {
    console.error("Error reading local storyreal.json:", err.message);
  }
  return [];
};

// Look up a story node in Mongo, falling back to the local seed file if it
// hasn't been synced yet (see POST /api/story/sync).
const findStoryNode = async (storyID) => {
  const story = await Story.findOne({ storyID });
  if (story) return story;
  return getLocalStoryJson().find((s) => s.storyID === storyID) || null;
};

/**
 * GET /api/story/current/me
 * Look up user, return their current story node and userState
 */
export const getCurrentStory = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const currentStoryId = user.currentStoryId || "01a";
    const story = await findStoryNode(currentStoryId);
    if (!story) {
      return res.status(404).json({ message: `Story node '${currentStoryId}' not found` });
    }

    return res.status(200).json({
      story,
      userState: {
        points: user.points ?? 0,
        inventory: user.inventory ?? {},
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/story/current/choice
 * Receive { storyId, choiceIndex }, validate, advance user.currentStoryId, detect "M" prefix minigames
 */
export const makeChoice = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { storyId, choiceIndex } = req.body || {};
    if (!storyId) {
      return res.status(400).json({ message: "storyId is required" });
    }

    const story = await findStoryNode(storyId);
    if (!story) {
      return res.status(404).json({ message: `Story node '${storyId}' not found` });
    }

    const parsedIndex = Number(choiceIndex);
    if (
      isNaN(parsedIndex) ||
      !Number.isInteger(parsedIndex) ||
      parsedIndex < 0 ||
      parsedIndex >= story.nextID.length
    ) {
      return res.status(400).json({ message: "Invalid choiceIndex" });
    }

    const targetStoryId = story.nextID[parsedIndex];
    user.currentStoryId = targetStoryId;
    await user.save();

    const userState = {
      points: user.points ?? 0,
      inventory: user.inventory ?? {},
    };

    // If target story is a minigame (starts with "M"), flag minigame trigger
    if (targetStoryId.startsWith("M")) {
      return res.status(200).json({
        minigame: { id: targetStoryId },
        nextStory: null,
        userState,
      });
    }

    const nextStory = await findStoryNode(targetStoryId);
    if (!nextStory) {
      return res.status(404).json({ message: `Target story node '${targetStoryId}' not found` });
    }

    return res.status(200).json({
      nextStory,
      minigame: null,
      userState,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/story/level-end
 * Receive { storyId, success }, branch based on win/fail for minigames or regular advance
 */
export const updateUserStoryOnLevelEnd = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { storyId, success } = req.body || {};
    if (!storyId) {
      return res.status(400).json({ message: "storyId is required" });
    }

    const story = await findStoryNode(storyId);
    if (!story) {
      return res.status(404).json({ message: `Story node '${storyId}' not found` });
    }

    let nextStoryId;
    if (storyId.startsWith("M")) {
      // Minigame branching: success -> nextID[0], fail -> nextID[1] || nextID[0]
      if (success === true) {
        nextStoryId = story.nextID[0];
      } else {
        nextStoryId = story.nextID[1] || story.nextID[0];
      }
    } else {
      nextStoryId = story.nextID[0];
    }

    if (!nextStoryId) {
      return res.status(400).json({ message: "No nextID defined for this story node" });
    }

    user.currentStoryId = nextStoryId;
    await user.save();

    const nextStory = await findStoryNode(nextStoryId);
    if (!nextStory) {
      return res.status(404).json({ message: `Next story node '${nextStoryId}' not found` });
    }

    return res.status(200).json({
      nextStory,
      userState: {
        points: user.points ?? 0,
        inventory: user.inventory ?? {},
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * GET /api/story/all
 * Returns all story nodes (public, unauthenticated)
 */
export const getAllStories = async (req, res) => {
  try {
    let stories = await Story.find({}).lean();
    if (!stories || stories.length === 0) {
      stories = getLocalStoryJson();
    }
    return res.status(200).json({
      count: stories.length,
      stories,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * GET /api/story/start
 * Returns the starting story node (public, unauthenticated)
 */
export const getStartingStory = async (req, res) => {
  try {
    const local = getLocalStoryJson();
    const startId = local.length > 0 ? local[0].storyID : "01a";
    let story = await Story.findOne({ storyID: startId }).lean();
    if (!story && local.length > 0) {
      story = local[0];
    }
    if (!story) {
      return res.status(404).json({ message: "Starting story node not found" });
    }
    return res.status(200).json({ story });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * GET /api/story/node/:storyID
 * Returns a specific story node by its ID (public, unauthenticated)
 */
export const getStoryNode = async (req, res) => {
  try {
    const { storyID } = req.params;
    let story = await Story.findOne({ storyID }).lean();
    if (!story) {
      story = getLocalStoryJson().find((s) => s.storyID === storyID);
    }
    if (!story) {
      return res.status(404).json({ message: `Story node '${storyID}' not found` });
    }
    return res.status(200).json({ story });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/story/advance
 * Advances to the next node without requiring an auth token (public, unauthenticated)
 * Body: { currentStoryId, choiceIndex, success }
 */
export const advanceStoryNoAuth = async (req, res) => {
  try {
    const { currentStoryId, choiceIndex, success } = req.body || {};
    if (!currentStoryId) {
      return res.status(400).json({ message: "currentStoryId is required" });
    }

    let story = await Story.findOne({ storyID: currentStoryId }).lean();
    if (!story) {
      story = getLocalStoryJson().find((s) => s.storyID === currentStoryId);
    }
    if (!story) {
      return res.status(404).json({ message: `Story node '${currentStoryId}' not found` });
    }

    let nextStoryId;

    if (currentStoryId.startsWith("M")) {
      // Minigame branching: success === true -> nextID[0], fail -> nextID[1] || nextID[0]
      if (success === true) {
        nextStoryId = story.nextID?.[0];
      } else {
        nextStoryId = story.nextID?.[1] || story.nextID?.[0];
      }
    } else if (typeof choiceIndex === "number" && story.nextID && story.nextID[choiceIndex]) {
      nextStoryId = story.nextID[choiceIndex];
    } else {
      nextStoryId = story.nextID?.[0];
    }

    if (!nextStoryId) {
      return res.status(200).json({
        nextStory: null,
        isEnd: true,
        message: "Reached the end of storyline branch",
      });
    }

    // Check if target node is a minigame
    if (nextStoryId.startsWith("M")) {
      return res.status(200).json({
        minigame: { id: nextStoryId },
        nextStory: null,
      });
    }

    let nextStory = await Story.findOne({ storyID: nextStoryId }).lean();
    if (!nextStory) {
      nextStory = getLocalStoryJson().find((s) => s.storyID === nextStoryId);
    }

    return res.status(200).json({
      nextStory,
      minigame: null,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/story/sync
 * Force sync from storyreal.json into MongoDB (public/dev endpoint)
 */
export const syncStoriesDirect = async (req, res) => {
  try {
    const stories = getLocalStoryJson();
    if (!stories || stories.length === 0) {
      return res.status(400).json({ message: "No stories found in storyreal.json" });
    }

    await Story.deleteMany({});
    await Story.insertMany(stories);
    const count = await Story.countDocuments();

    return res.status(200).json({
      message: `Successfully synchronized ${count} stories into MongoDB!`,
      count,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
