import Story from "../models/storySchema.js";
import User from "../models/user.js";
import { STORY, STORY_BY_ID, STORY_PHASE, isPhaseEnding, loadControl, getStory, assertRunning, isMinigame, getDynamicStoryNode, updatePillarProgress } from "../services/storyContent.js";
import { assertPhaseAccess, phaseStatus, phaseRevisionFilter } from "../services/phaseAccess.js";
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
  const control = await runningControl();
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError(404, "User not found");
  assertPhaseAccess(user, control, STORY_PHASE.get(user.currentStoryId) || 1);
  let currentStoryId = user.currentStoryId || STORY[0].storyID;
  if (!STORY_BY_ID.has(currentStoryId)) {
    // Retain staging's missing-checkpoint recovery without overwriting an admin move.
    assertPhaseAccess(user, control, 1);
    const updated = await User.updateOne({ _id: user._id, currentStoryId: user.currentStoryId, sessionId: req.user.sessionId, ...phaseRevisionFilter(user) }, { $set: { currentStoryId: "01a" } });
    if (!updated.matchedCount) throw new AppError(409, "Team progress or session changed. Reload to continue.");
    currentStoryId = "01a";
    user.currentStoryId = currentStoryId;
  }
  const story = getDynamicStoryNode(getStory(currentStoryId), user);
  res.json({ story, userState: state(user) });
});

export const getTeamPhaseAccess = asyncHandler(async (req, res) => {
  const [control, user] = await Promise.all([loadControl(), User.findById(req.user._id).select("currentStoryId phaseAccess phaseCompletion").lean()]);
  if (!user) throw new AppError(404, "User not found");
  const current = phaseStatus(user, control, STORY_PHASE.get(user.currentStoryId) || 1);
  const status = current.allowed ? phaseStatus(user, control) : current;
  res.set("Cache-Control", "no-store").json({ ...status, revision: control.revision, paused: control.paused });
});

async function advanceTeam(req, res, levelEnd = false) {
  const control = await runningControl();
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError(404, "User not found");
  const { storyId, success, choiceIndex } = req.body || {};
  if (storyId !== user.currentStoryId) throw new AppError(409, "This is not the team's current section. Reload to continue.");
  const currentPhase = STORY_PHASE.get(storyId) || 1;
  assertPhaseAccess(user, control, currentPhase);
  const node = getDynamicStoryNode(getStory(storyId), user);
  if (isPhaseEnding(storyId, currentPhase) && currentPhase < 3) assertPhaseAccess(user, control, currentPhase + 1);
  if (!node.nextID.length) return res.json({ nextStory: null, minigame: null, isEnd: true, userState: state(user) });
  const destination = nextId(node, { choiceIndex: levelEnd ? 0 : choiceIndex, success });
  if (!destination) return res.json({ nextStory: null, minigame: null, isEnd: true, userState: state(user) });
  updatePillarProgress(user, destination);
  const nextStory = getDynamicStoryNode(getStory(destination), user);
  const nextPhase = STORY_PHASE.get(destination);
  if (nextPhase !== currentPhase) assertPhaseAccess(user, control, nextPhase);
  const fields = { currentStoryId: nextStory.storyID, inventory: user.inventory };
  if (isPhaseEnding(storyId, currentPhase) && !user.phaseCompletion?.[currentPhase]) fields[`phaseCompletion.${currentPhase}`] = new Date();
  if (isPhaseEnding(destination, nextPhase) && !user.phaseCompletion?.[nextPhase]) fields[`phaseCompletion.${nextPhase}`] = new Date();
  const updated = await User.updateOne({ _id: user._id, currentStoryId: storyId, sessionId: req.user.sessionId, ...phaseRevisionFilter(user) }, { $set: fields });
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
