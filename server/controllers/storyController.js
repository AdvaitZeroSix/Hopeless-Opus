import Story from "../models/storySchema.js";
import User from "../models/user.js";
import { STORY, loadControl, getStory, assertRunning, isMinigame, getDynamicStoryNode, updatePillarProgress } from "../services/storyContent.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

const state = (user) => ({ points: user.points ?? 0, inventory: user.inventory ?? {} });

async function runningControl() {
  const control = await loadControl();
  assertRunning(control);
  return control;
}

function nextId(node, { choiceIndex = 0, success } = {}) {
  if (isMinigame(node.storyID)) {
    if (typeof success !== "boolean") throw new AppError(400, "A minigame outcome is required");
    return success ? node.nextID[0] : node.nextID[1] || node.nextID[0];
  }
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= node.nextID.length) throw new AppError(400, "Invalid choiceIndex");
  return node.nextID[choiceIndex];
}

export const getRuntimeStatus = asyncHandler(async (_req, res) => {
  const { paused, notice, revision } = await loadControl();
  res.json({ paused, notice, revision });
});

export const getCurrentStory = asyncHandler(async (req, res) => {
  await runningControl();
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError(404, "User not found");
  const story = getDynamicStoryNode(getStory(user.currentStoryId || STORY[0].storyID), user);
  res.json({ story, userState: state(user) });
});

async function advanceTeam(req, res, levelEnd = false) {
  await runningControl();
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError(404, "User not found");
  const { storyId, success, choiceIndex } = req.body || {};
  if (storyId !== user.currentStoryId) throw new AppError(409, "This is not the team's current section. Reload to continue.");
  const node = getDynamicStoryNode(getStory(storyId), user);
  const destination = nextId(node, { choiceIndex: levelEnd ? 0 : choiceIndex, success });
  if (!destination) return res.json({ nextStory: null, minigame: null, isEnd: true, userState: state(user) });
  updatePillarProgress(user, destination);
  const nextStory = getDynamicStoryNode(getStory(destination), user);
  const updated = await User.updateOne({ _id: user._id, currentStoryId: storyId, sessionId: req.user.sessionId }, { $set: { currentStoryId: nextStory.storyID, inventory: user.inventory } });
  if (!updated.matchedCount) throw new AppError(409, "Team progress or session changed. Reload to continue.");
  res.json({ nextStory: isMinigame(nextStory.storyID) ? null : nextStory, minigame: isMinigame(nextStory.storyID) ? { id: nextStory.storyID } : null, userState: state(user) });
}

export const makeChoice = asyncHandler((req, res) => advanceTeam(req, res));
export const updateUserStoryOnLevelEnd = asyncHandler((req, res) => advanceTeam(req, res, true));

export const getAllStories = asyncHandler(async (_req, res) => {
  await runningControl();
  const stories = STORY;
  res.json({ count: stories.length, stories });
});
export const getStartingStory = asyncHandler(async (_req, res) => { await runningControl(); res.json({ story: STORY[0] }); });
export const getStoryNode = asyncHandler(async (req, res) => { await runningControl(); res.json({ story: getStory(req.params.storyID) }); });

// Public previews do not persist team progress or contribute analytics/rewards.
export const advanceStoryNoAuth = asyncHandler(async (req, res) => {
  await runningControl();
  const { currentStoryId, choiceIndex, success } = req.body || {};
  const node = getStory(currentStoryId);
  const destination = node.nextID.length ? nextId(node, { choiceIndex, success }) : null;
  if (!destination) return res.json({ nextStory: null, minigame: null, isEnd: true });
  const nextStory = getStory(destination);
  res.json({ nextStory: isMinigame(nextStory.storyID) ? null : nextStory, minigame: isMinigame(nextStory.storyID) ? { id: nextStory.storyID } : null });
});

export const syncStoriesDirect = asyncHandler(async (_req, res) => {
  const stories = STORY;
  await Story.bulkWrite(stories.map((node) => ({ replaceOne: { filter: { storyID: node.storyID }, replacement: node, upsert: true } })));
  res.json({ message: `Synchronized ${stories.length} story sections`, count: stories.length });
});
