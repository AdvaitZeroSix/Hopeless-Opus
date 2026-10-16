import Story from "../models/storySchema.js";
import User from "../models/user.js";
import { STORY, STORY_BY_ID, STORY_PHASE, isPhaseEnding, loadControl, getStory, assertRunning, isMinigame, getDynamicStoryNode, updatePillarProgress } from "../services/storyContent.js";
import { assertPhaseAccess, phaseStatus, phaseRevisionFilter } from "../services/phaseAccess.js";
import { normalizeMinigameId } from "../config/minigameRules.js";
import { scoreMinigameCompletion } from "../services/minigameScoring.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

const state = (user) => ({ points: user.points ?? 0, inventory: user.inventory ?? {}, globalStartTime: user.globalStartTime ?? null });

async function runningControl() {
  const control = await loadControl();
  assertRunning(control);
  return control;
}

// MG1BD is an alternate-branch alias of MG1B (same puzzle, see minigameRules.js);
// treat the two as the same node when checking "is the team still here".
function sameStoryNode(a, b) {
  if (!a || !b) return false;
  if (a.toUpperCase() === b.toUpperCase()) return true;
  return isMinigame(a) && isMinigame(b) && normalizeMinigameId(a) === normalizeMinigameId(b);
}

function nextId(node, { choiceIndex = 0, success, skipped = false } = {}) {
  if (isMinigame(node.storyID)) {
    if (typeof success !== "boolean") throw new AppError(400, "A minigame outcome is required");
    return success && !skipped ? node.nextID[0] : node.nextID[1] || node.nextID[0];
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

  if (!user.globalStartTime) {
    user.globalStartTime = Date.now();
    await user.save();
  }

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
  const [control, user] = await Promise.all([loadControl(), User.findById(req.user._id).select("teamId currentStoryId phaseAccess phaseCompletion").lean()]);
  if (!user) throw new AppError(404, "User not found");
  const current = phaseStatus(user, control, STORY_PHASE.get(user.currentStoryId) || 1);
  const status = current.allowed ? phaseStatus(user, control) : current;
  res.set("Cache-Control", "no-store").json({ ...status, revision: control.revision, paused: control.paused });
});

async function advanceTeam(req, res, levelEnd = false) {
  const control = await runningControl();
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError(404, "User not found");
  const { storyId, success, skipped = false, choiceIndex } = req.body || {};
  if (!storyId) throw new AppError(400, "storyId is required");
  if (!sameStoryNode(storyId, user.currentStoryId)) throw new AppError(409, "This is not the team's current section. Reload to continue.");

  const originalStoryId = user.currentStoryId;
  const currentPhase = STORY_PHASE.get(originalStoryId) || 1;
  assertPhaseAccess(user, control, currentPhase);
  const node = getDynamicStoryNode(getStory(originalStoryId), user);
  if (isPhaseEnding(originalStoryId, currentPhase) && currentPhase < 3) assertPhaseAccess(user, control, currentPhase + 1);

  // Score the minigame being left exactly once, from server-tracked session
  // state only (never from client-supplied hints/retries/time).
  const scoring = levelEnd && isMinigame(node.storyID) ? scoreMinigameCompletion(user, node.storyID, { won: success === true, skipped }) : null;
  // The story must branch on what scoreMinigameCompletion actually recorded,
  // not on whatever this request claims — on a first call that's the same
  // server-verified outcome (it can override a claimed win to a loss, e.g. a
  // timeout), and on a replayed/duplicate level-end call it's the result
  // recorded the first time, so a second call with success:true can't walk a
  // lost/skipped/timed-out session onto the win branch.
  const effectiveSuccess = scoring ? scoring.game.won : success;
  const effectiveSkipped = scoring ? scoring.game.skipped : skipped;

  if (!node.nextID.length) return res.json({ nextStory: null, minigame: null, isEnd: true, userState: state(user) });
  const destination = nextId(node, { choiceIndex: levelEnd ? 0 : choiceIndex, success: effectiveSuccess, skipped: effectiveSkipped });
  if (!destination) return res.json({ nextStory: null, minigame: null, isEnd: true, userState: state(user) });

  updatePillarProgress(user, destination);
  const nextStory = getDynamicStoryNode(getStory(destination), user);
  const nextPhase = STORY_PHASE.get(destination);
  if (nextPhase !== currentPhase) assertPhaseAccess(user, control, nextPhase);

  const fields = { currentStoryId: nextStory.storyID, inventory: user.inventory };
  if (scoring) {
    fields.points = user.points;
    fields.minigames = user.minigames;
  }
  if (!user.globalStartTime) {
    user.globalStartTime = Date.now();
    fields.globalStartTime = user.globalStartTime;
  }
  if (isPhaseEnding(originalStoryId, currentPhase) && !user.phaseCompletion?.[currentPhase]) fields[`phaseCompletion.${currentPhase}`] = new Date();
  if (isPhaseEnding(destination, nextPhase) && !user.phaseCompletion?.[nextPhase]) fields[`phaseCompletion.${nextPhase}`] = new Date();

  // Conditional on the node we read from: a concurrent request that already
  // moved the team is rejected here instead of silently double-advancing/scoring.
  const updated = await User.updateOne({ _id: user._id, currentStoryId: originalStoryId, sessionId: req.user.sessionId, ...phaseRevisionFilter(user) }, { $set: fields });
  if (!updated.matchedCount) throw new AppError(409, "Team progress or session changed. Reload to continue.");

  res.json({
    nextStory: isMinigame(nextStory.storyID) ? null : nextStory,
    minigame: isMinigame(nextStory.storyID) ? { id: nextStory.storyID } : null,
    userState: state(user),
    score: scoring?.score,
  });
}

export const makeChoice = asyncHandler((req, res) => advanceTeam(req, res));
export const updateUserStoryOnLevelEnd = asyncHandler((req, res) => advanceTeam(req, res, true));

// Walks forward from the team's own current node, for client-side asset
// prefetch and next-node prediction. Bounded by `limit` and cut off at the
// edge of the team's current phase, so it can never reveal a later phase's
// nodes (unlike the old /all dump of the entire STORY array).
export const getUpcomingNodes = asyncHandler(async (req, res) => {
  const control = await runningControl();
  const user = await User.findById(req.user._id).select("currentStoryId phaseAccess phaseCompletion teamId").lean(); // the fields phaseStatus() reads
  if (!user) throw new AppError(404, "User not found");
  const currentPhase = STORY_PHASE.get(user.currentStoryId) || 1;
  assertPhaseAccess(user, control, currentPhase);

  const limit = Math.min(Number(req.query.limit) || 25, 50);
  const seen = new Set();
  const queue = user.currentStoryId && STORY_BY_ID.has(user.currentStoryId) ? [user.currentStoryId] : [];
  const nodes = [];
  while (queue.length && nodes.length < limit) {
    const id = queue.shift();
    if (seen.has(id) || STORY_PHASE.get(id) !== currentPhase) continue;
    seen.add(id);
    const node = STORY_BY_ID.get(id);
    if (!node) continue;
    nodes.push(node);
    queue.push(...(node.nextID || []));
  }
  res.json({ nodes });
});

export const syncStoriesDirect = asyncHandler(async (_req, res) => {
  await Story.bulkWrite(STORY.map((node) => ({ replaceOne: { filter: { storyID: node.storyID }, replacement: node, upsert: true } })));
  res.json({ message: `Synchronized ${STORY.length} story sections`, count: STORY.length });
});
