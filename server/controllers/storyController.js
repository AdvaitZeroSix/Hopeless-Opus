import Story from "../models/storySchema.js";
import User from "../models/user.js";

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

    const currentStoryId = user.currentStoryId || "0001";
    const story = await Story.findOne({ storyID: currentStoryId });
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
    return res.status(500).json({ message: err.message || "Internal server error" });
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

    const story = await Story.findOne({ storyID: storyId });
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

    const nextStory = await Story.findOne({ storyID: targetStoryId });
    if (!nextStory) {
      return res.status(404).json({ message: `Target story node '${targetStoryId}' not found` });
    }

    return res.status(200).json({
      nextStory,
      minigame: null,
      userState,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Internal server error" });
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

    const story = await Story.findOne({ storyID: storyId });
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

    const nextStory = await Story.findOne({ storyID: nextStoryId });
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
    return res.status(500).json({ message: err.message || "Internal server error" });
  }
};
