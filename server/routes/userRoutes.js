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
import { protect } from "../middlewares/protect.js";

const router = express.Router();

// Public auth routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/refresh", refreshtoken);
router.post("/logout", logout);

// Protected routes
router.get("/me", protect, getme);
router.post("/change-password", protect, changePassword);

// Management routes
router.get("/", protect, getAllUsers);
router.get("/:id", protect, getUserById);
router.put("/:id", protect, updateUser);
router.delete("/:id", protect, deleteUser);

export default router;
