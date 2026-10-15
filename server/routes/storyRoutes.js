import express from "express";
import {
  getCurrentStory,
  makeChoice,
  updateUserStoryOnLevelEnd,
  getUpcomingNodes,
  syncStoriesDirect,
  getRuntimeStatus,
  getTeamPhaseAccess,
} from "../controllers/storyController.js";
import { protect, restrictTo } from "../middlewares/protect.js";

const router = express.Router();
router.get("/status", getRuntimeStatus);

router.post("/sync", protect, restrictTo("admin"), syncStoriesDirect);

// Authenticated team story routes
router.get("/current/me", protect, getCurrentStory);
router.get("/phase-access", protect, getTeamPhaseAccess);
router.get("/upcoming", protect, getUpcomingNodes);
router.post("/current/choice", protect, makeChoice);
router.post("/level-end", protect, updateUserStoryOnLevelEnd);

export default router;
