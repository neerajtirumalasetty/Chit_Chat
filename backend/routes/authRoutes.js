import express from "express";
import {
  register,
  login,
  refresh,
  logout,
  getMe,
  updateProfile,
  updateProfilePic,
  changePassword,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  validateRegister,
  validateLogin,
  validatePasswordChange,
} from "../middleware/validateMiddleware.js";
import { authLimiter } from "../middleware/rateLimitMiddleware.js";

const router = express.Router();

// Public routes
router.post("/register", authLimiter, validateRegister, register);
router.post("/login", authLimiter, validateLogin, login);
router.post("/refresh", refresh);

// Private routes (require valid access token)
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);
router.put("/profile-pic", protect, updateProfilePic);
router.put("/change-password", protect, validatePasswordChange, changePassword);

export default router;
