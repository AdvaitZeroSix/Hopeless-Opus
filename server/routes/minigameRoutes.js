import express from "express";
import { protect } from "../middlewares/protect.js";
import { loadControl, assertRunning, STORY_PHASE } from "../services/storyContent.js";
import { assertPhaseAccess } from "../services/phaseAccess.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  startMinigame,
  beginMinigame,
  unlockHint,
  recordRetryOrReset,
  skipMinigame,
  completeMinigame,
  getMinigameStatus,
} from "../controllers/minigameController.js";

const router = express.Router();

// All minigame scoring endpoints require a valid JWT token
router.use(protect);
router.use(asyncHandler(async (req, _res, next) => {
  const control = await loadControl();
  assertRunning(control);
  assertPhaseAccess(req.user, control, STORY_PHASE.get(req.user.currentStoryId) || 1);
  next();
}));

router.post("/start", startMinigame);
router.post("/begin", beginMinigame);
router.post("/hint", unlockHint);
router.post("/retry-reset", recordRetryOrReset);
router.post("/skip", skipMinigame);
router.post("/complete", completeMinigame);
router.get("/status/:minigameId", getMinigameStatus);

export default router;
