import express from "express";
import rateLimit from "express-rate-limit";
import {
  registerUser,
  loginUser,
  getme,
  refreshtoken,
  logout,
  changePassword,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  forgotPassword,
  verifyResetToken,
  resetPassword,
  getLeaderboard,
} from "../controllers/userController.js";
import { protect, restrictTo, selfOrAdmin } from "../middlewares/protect.js";

const router = express.Router();

// Throttle brute-force/credential-stuffing attempts against auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again later" },
});

// Public auth routes
// Registration has no rate limiter: the event expects hundreds of teams
// registering in the same short window, so throttling by IP would block
// legitimate signups rather than abuse. Login keeps authLimiter — it's a
// real brute-force target, and 20 req/15min per IP comfortably covers
// legitimate retries when a later phase opens.
router.post("/register", registerUser);
router.post("/login", authLimiter, loginUser);
router.post("/refresh", refreshtoken);
router.post("/logout", logout);
// Password reset routes
router.post("/forgot-password", authLimiter, forgotPassword);
router.get("/verify-reset-token/:token", verifyResetToken);
router.post("/reset-password/:token", authLimiter, resetPassword);


// Leaderboard route (public, placed before /:id)
router.get("/leaderboard", getLeaderboard);

// Protected routes
router.get("/me", protect, getme);
router.post("/change-password", protect, changePassword);

// Management routes (admin-only, except viewing/editing your own team)
router.get("/", protect, restrictTo("admin"), getAllUsers);
router.get("/:id", protect, selfOrAdmin, getUserById);
router.put("/:id", protect, selfOrAdmin, updateUser);
router.delete("/:id", protect, restrictTo("admin"), deleteUser);

export default router;
