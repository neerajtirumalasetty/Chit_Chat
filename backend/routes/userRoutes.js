import express from "express";
import {
  searchUsers,
  getUserById,
  blockUser,
  unblockUser,
  getBlockedUsers,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect); // every user route requires authentication

router.get("/search", searchUsers);
router.get("/blocked", getBlockedUsers);
router.get("/:id", getUserById);
router.post("/:id/block", blockUser);
router.post("/:id/unblock", unblockUser);

export default router;
