import express from "express";
import {
  getCurrentStory,
  makeChoice,
  updateUserStoryOnLevelEnd,
  getAllStories,
  getStartingStory,
  getStoryNode,
  advanceStoryNoAuth,
  syncStoriesDirect,
  getRuntimeStatus,
  getTeamPhaseAccess,
} from "../controllers/storyController.js";
import { protect, restrictTo } from "../middlewares/protect.js";

const router = express.Router();
router.get("/status", getRuntimeStatus);

router.get("/all", protect, getAllStories);

// Public story preview & run routes (No authentication required)
router.get("/start", getStartingStory);
router.get("/node/:storyID", getStoryNode);
router.post("/advance", advanceStoryNoAuth);
router.post("/sync", protect, restrictTo("admin"), syncStoriesDirect);

// Authenticated team story routes
router.get("/current/me", protect, getCurrentStory);
router.get("/phase-access", protect, getTeamPhaseAccess);
router.post("/current/choice", protect, makeChoice);
router.post("/level-end", protect, updateUserStoryOnLevelEnd);

export default router;
