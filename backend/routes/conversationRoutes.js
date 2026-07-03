import express from "express";
import {
  createOrGetDirectConversation,
  getMyConversations,
  getConversationById,
  updateConversationSettings,
  getConversationMedia,
} from "../controllers/conversationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", createOrGetDirectConversation);
router.get("/", getMyConversations);
router.get("/:id", getConversationById);
router.put("/:id/settings", updateConversationSettings);
router.get("/:id/media", getConversationMedia);

export default router;
