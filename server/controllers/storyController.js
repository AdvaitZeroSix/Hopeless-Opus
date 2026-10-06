import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Story from "../models/storySchema.js";
import User from "../models/user.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// storyreal.json (Phase 1) and storyphase2.json (Phase 2) are the source of truth.
const phase1Path = path.join(__dirname, "../story/storyreal.json");
const phase2Path = path.join(__dirname, "../story/storyphase2.json");

const STORY_PHASE1 = fs.existsSync(phase1Path)
  ? JSON.parse(fs.readFileSync(phase1Path, "utf-8"))
  : [];
const STORY_PHASE2 = fs.existsSync(phase2Path)
  ? JSON.parse(fs.readFileSync(phase2Path, "utf-8"))
  : [];

const STORY = [...STORY_PHASE1, ...STORY_PHASE2];
const STORY_BY_ID = new Map(STORY.map((s) => [s.storyID, s]));
const getLocalStoryJson = () => STORY;

// Matches both Phase 1 (MG1A, MG2) and Phase 2 (2_MG8, 2_MG9A, etc.) minigame handoffs
const isMinigameId = (id) => Boolean(id && (/^(?:2_)?MG/i.test(id) || id.startsWith("M")));

const findStoryNode = async (storyID) => STORY_BY_ID.get(storyID) || null;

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

    // If target story is a minigame (starts with "M" or matches 2_MG*), flag minigame trigger
    if (isMinigameId(targetStoryId)) {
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
    if (isMinigameId(storyId)) {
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
    const stories = getLocalStoryJson();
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
    const story = getLocalStoryJson()[0];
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
    const story = await findStoryNode(storyID);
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

    const story = await findStoryNode(currentStoryId);
    if (!story) {
      return res.status(404).json({ message: `Story node '${currentStoryId}' not found` });
    }

    let nextStoryId;

    if (isMinigameId(currentStoryId)) {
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
    if (isMinigameId(nextStoryId)) {
      return res.status(200).json({
        minigame: { id: nextStoryId },
        nextStory: null,
      });
    }

    const nextStory = await findStoryNode(nextStoryId);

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
