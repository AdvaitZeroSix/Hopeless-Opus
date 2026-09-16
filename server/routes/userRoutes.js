import express from "express";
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
} from "../controllers/userController.js";
import { protect, restrictTo, selfOrAdmin } from "../middlewares/protect.js";

const router = express.Router();

// Public auth routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/refresh", refreshtoken);
router.post("/logout", logout);

// Protected routes
router.get("/me", protect, getme);
router.post("/change-password", protect, changePassword);

// Management routes (admin-only, except viewing/editing your own team)
router.get("/", protect, restrictTo("admin"), getAllUsers);
router.get("/:id", protect, selfOrAdmin, getUserById);
router.put("/:id", protect, selfOrAdmin, updateUser);
router.delete("/:id", protect, restrictTo("admin"), deleteUser);

export default router;
