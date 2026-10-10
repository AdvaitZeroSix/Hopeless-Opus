import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Story from "../models/storySchema.js";
import User from "../models/user.js";
import { MINIGAME_RULES, normalizeMinigameId } from "../config/minigameRules.js";
import { calculateScore } from "../utils/scoringService.js";
import { loadControl, STORY_PHASE } from "../services/storyContent.js";
import { phaseStatus } from "../services/phaseAccess.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// storyreal.json (Phase 1), storyphase2.json (Phase 2), and storyphase3.json (Phase 3) are the source of truth.
const phase1Path = path.join(__dirname, "../story/storyreal.json");
const phase2Path = path.join(__dirname, "../story/storyphase2.json");
const phase3Path = path.join(__dirname, "../story/storyphase3.json");

const STORY_PHASE1 = fs.existsSync(phase1Path)
  ? JSON.parse(fs.readFileSync(phase1Path, "utf-8"))
  : [];
const STORY_PHASE2 = fs.existsSync(phase2Path)
  ? JSON.parse(fs.readFileSync(phase2Path, "utf-8"))
  : [];
const STORY_PHASE3 = fs.existsSync(phase3Path)
  ? JSON.parse(fs.readFileSync(phase3Path, "utf-8"))
  : [];

const STORY = [...STORY_PHASE1, ...STORY_PHASE2, ...STORY_PHASE3];
const STORY_BY_ID = new Map(STORY.map((s) => [s.storyID, s]));
const getLocalStoryJson = () => STORY;

// Matches Phase 1 (MG1A, MG2), Phase 2 (2_MG8, 2_MG9A, etc.), and Phase 3 (3_MG14, etc.) minigame handoffs
const isMinigameId = (id) =>
  Boolean(id && (/^(?:[123]_)?MG/i.test(id) || /^(?:[123]_)?M\d+/i.test(id) || (typeof id === "string" && id.startsWith("M"))));

const findStoryNode = async (storyID) => STORY_BY_ID.get(storyID) || null;

/**
 * Helper to update user inventory/pillars state when reaching milestone nodes
 */
export const updatePillarProgress = (user, currentNodeId) => {
  if (!user) return;
  if (!user.inventory) user.inventory = {};
  if (!user.inventory.pillars) {
    user.inventory.pillars = { materials: false, knowledge: false, power: false };
  }

  // Check if a milestone node was reached
  if (currentNodeId === "2_2011a" || (typeof currentNodeId === "string" && currentNodeId.startsWith("2_20"))) {
    if (currentNodeId === "2_2011a") user.inventory.pillars.materials = true;
  }
  if (currentNodeId === "2_3H" || currentNodeId === "2_3G" || currentNodeId === "2_3G_2") {
    user.inventory.pillars.knowledge = true;
  }
  if (currentNodeId === "2_4m" || currentNodeId === "2_4L") {
    user.inventory.pillars.power = true;
  }

  if (typeof user.markModified === "function") {
    user.markModified("inventory");
  }
};

/**
 * Filter dynamic story choices based on which pillars are completed
 */
export const getDynamicStoryNode = (story, user) => {
  if (!story) return null;
  const pillars = user?.inventory?.pillars || { materials: false, knowledge: false, power: false };

  // Pillar ending choice nodes:
  // Materials done: 2_2011a
  // Knowledge done: 2_3G, 2_3G_2, 2_3H
  // Power done: 2_4m
  const isPillarChoiceNode =
    story.storyID === "2_2011a" ||
    story.storyID === "2_3G" ||
    story.storyID === "2_3G_2" ||
    story.storyID === "2_3H" ||
    story.storyID === "2_4m";

  if (!isPillarChoiceNode) {
    return story;
  }

  // If all 3 pillars are completed, route straight to finale 2_4n
  if (pillars.materials && pillars.knowledge && pillars.power) {
    return {
      ...story,
      nextID: ["2_4n"],
      choice: ["Complete the Kamal Yantra."],
    };
  }

  // Filter nextID and choice to only offer remaining uncompleted pillars
  const filteredNextID = [];
  const filteredChoice = [];

  story.nextID.forEach((nextId, index) => {
    const isMaterials = nextId === "2_201";
    const isKnowledge = nextId === "2_3A";
    const isPower = nextId === "2_4a";

    if (isMaterials && !pillars.materials) {
      filteredNextID.push(nextId);
      if (story.choice && story.choice[index]) filteredChoice.push(story.choice[index]);
    } else if (isKnowledge && !pillars.knowledge) {
      filteredNextID.push(nextId);
      if (story.choice && story.choice[index]) filteredChoice.push(story.choice[index]);
    } else if (isPower && !pillars.power) {
      filteredNextID.push(nextId);
      if (story.choice && story.choice[index]) filteredChoice.push(story.choice[index]);
    }
  });

  return {
    ...story,
    nextID: filteredNextID.length > 0 ? filteredNextID : ["2_4n"],
    choice: filteredChoice.length > 0 ? filteredChoice : (filteredNextID.length === 0 ? ["Complete the Kamal Yantra."] : []),
  };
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

    // Initialize global tournament timer on first load if not present
    if (!user.globalStartTime) {
      user.globalStartTime = Date.now();
      await user.save();
    }

    const currentStoryId = user.currentStoryId || "01a";
    let story = await findStoryNode(currentStoryId);
    if (!story) {
      console.warn(`Story node '${currentStoryId}' not found for user ${user._id}, falling back to 01a`);
      story = await findStoryNode("01a");
      user.currentStoryId = "01a";
      await user.save().catch(() => {});
    }
    if (!story) {
      return res.status(404).json({ message: `Story node '${currentStoryId}' not found` });
    }

    const dynamicStory = getDynamicStoryNode(story, user);

    return res.status(200).json({
      story: dynamicStory,
      userState: {
        points: user.points ?? 0,
        inventory: user.inventory ?? {},
        globalStartTime: user.globalStartTime ?? null,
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

    const dynamicStory = getDynamicStoryNode(story, user);

    const parsedIndex = Number(choiceIndex);
    if (
      isNaN(parsedIndex) ||
      !Number.isInteger(parsedIndex) ||
      parsedIndex < 0 ||
      parsedIndex >= dynamicStory.nextID.length
    ) {
      return res.status(400).json({ message: "Invalid choiceIndex" });
    }

    const targetStoryId = dynamicStory.nextID[parsedIndex];
    user.currentStoryId = targetStoryId;
    updatePillarProgress(user, targetStoryId);

    // Initialize global timer if first interaction
    if (!user.globalStartTime) {
      user.globalStartTime = Date.now();
    }

    await user.save();

    const userState = {
      points: user.points ?? 0,
      inventory: user.inventory ?? {},
      globalStartTime: user.globalStartTime,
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

    const nextDynamicStory = getDynamicStoryNode(nextStory, user);

    return res.status(200).json({
      nextStory: nextDynamicStory,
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
 * Receive { storyId, success, skipped, hintsUsed, retries, timeTakenSeconds }, branch based on win/fail for minigames or regular advance
 */
export const updateUserStoryOnLevelEnd = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const {
      storyId,
      success,
      skipped = false,
      hintsUsed,
      retries,
      timeTakenSeconds,
    } = req.body || {};

    if (!storyId) {
      return res.status(400).json({ message: "storyId is required" });
    }

    if (user.currentStoryId && user.currentStoryId.toUpperCase() !== storyId.toUpperCase()) {
      return res.status(403).json({ message: "Forbidden: Not currently at this story node" });
    }

    const story = await findStoryNode(storyId);
    if (!story) {
      return res.status(404).json({ message: `Story node '${storyId}' not found` });
    }

    // Handle minigame scoring and session recording
    if (isMinigameId(storyId)) {
      const normId = normalizeMinigameId(storyId);
      const rules = MINIGAME_RULES[normId] || { baseScore: 100, timerSeconds: 300 };

      let session = user.minigames.find((g) => g.minigameId === normId);
      if (!session) {
        session = {
          minigameId: normId,
          startedAt: new Date(),
          timerSeconds: rules.timerSeconds,
        };
        user.minigames.push(session);
      }

      // Only calculate score and award points if not already completed
      if (!session.completed) {
        // Compute time taken (server fallback or client reported)
        const elapsedServer = session.startedAt
          ? Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)
          : 0;
        const actualTimeTaken =
          timeTakenSeconds !== undefined ? Number(timeTakenSeconds) : elapsedServer;

        const totalHints =
          hintsUsed !== undefined ? Number(hintsUsed) : session.hintsUsed || 0;
        const totalRetries =
          retries !== undefined ? Number(retries) : session.retries || 0;

        // Score calculation using the official decay formula
        const earnedScore = calculateScore({
          baseScore: rules.baseScore || 100,
          timerSeconds: rules.timerSeconds || 300,
          timeTakenSeconds: actualTimeTaken,
          hintsUsed: totalHints,
          retries: totalRetries,
          skipped: Boolean(skipped),
          won: success === true && !skipped,
        });

        // Update session metrics
        session.completed = true;
        session.completedAt = new Date();
        session.timeTakenSeconds = actualTimeTaken;
        session.hintsUsed = totalHints;
        session.retries = totalRetries;
        session.skipped = Boolean(skipped);
        session.won = success === true && !skipped;
        session.score = earnedScore;

        // Update total player score
        user.points = Math.max(0, (user.points || 0) + earnedScore);
        user.markModified("minigames");
      }
    }

    let nextStoryId;
    if (isMinigameId(storyId)) {
      // Minigame branching: success/skipped -> nextID[0], fail -> nextID[1] || nextID[0]
      if (success === true || skipped === true) {
        nextStoryId = story.nextID[0];
      } else {
        nextStoryId = story.nextID[1] || story.nextID[0];
      }
    } else {
      const dynamicStory = getDynamicStoryNode(story, user);
      nextStoryId = dynamicStory.nextID[0];
    }

    if (!nextStoryId) {
      return res.status(400).json({ message: "No nextID defined for this story node" });
    }

    user.currentStoryId = nextStoryId;
    updatePillarProgress(user, nextStoryId);
    await user.save();

    const nextStory = await findStoryNode(nextStoryId);
    if (!nextStory) {
      return res.status(404).json({ message: `Next story node '${nextStoryId}' not found` });
    }

    const nextDynamicStory = getDynamicStoryNode(nextStory, user);

    return res.status(200).json({
      nextStory: nextDynamicStory,
      userState: {
        points: user.points ?? 0,
        inventory: user.inventory ?? {},
        globalStartTime: user.globalStartTime ?? null,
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

/**
 * GET /api/story/status
 * Runtime control state (pause/notice/revision) for clients polling game availability.
 */
export const getRuntimeStatus = async (req, res) => {
  try {
    const { paused, notice, revision } = await loadControl();
    return res.status(200).json({ paused, notice, revision });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * GET /api/story/phase-access
 * Team's phase access state. Read-only view over the shared control document;
 * scoring and progression stay authoritative in the endpoints above.
 */
export const getTeamPhaseAccess = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const [control, user] = await Promise.all([
      loadControl(),
      User.findById(userId).select("currentStoryId phaseAccess phaseCompletion").lean(),
    ]);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const current = phaseStatus(user, control, STORY_PHASE.get(user.currentStoryId) || 1);
    const status = current.allowed ? phaseStatus(user, control) : current;
    return res.status(200).json({ ...status, revision: control.revision, paused: control.paused });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
