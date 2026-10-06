import express from "express";
import { protect } from "../middlewares/protect.js";
import {
  startMinigame,
  unlockHint,
  recordRetryOrReset,
  skipMinigame,
  completeMinigame,
  getMinigameStatus,
} from "../controllers/minigameController.js";

const router = express.Router();

// All minigame scoring endpoints require a valid JWT token
router.use(protect);

router.post("/start", startMinigame);
router.post("/hint", unlockHint);
router.post("/retry-reset", recordRetryOrReset);
router.post("/skip", skipMinigame);
router.post("/complete", completeMinigame);
router.get("/status/:minigameId", getMinigameStatus);

export default router;
