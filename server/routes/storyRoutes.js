import express from "express";
import {
  getCurrentStory,
  makeChoice,
  updateUserStoryOnLevelEnd,
} from "../controllers/storyController.js";
import { protect } from "../middlewares/protect.js";

const router = express.Router();

// All story routes require authentication
router.get("/current/me", protect, getCurrentStory);
router.post("/current/choice", protect, makeChoice);
router.post("/level-end", protect, updateUserStoryOnLevelEnd);

export default router;
