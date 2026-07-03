import express from "express";
import {
  createGroup,
  updateGroupInfo,
  addMembers,
  removeMember,
  promoteToAdmin,
  demoteAdmin,
  joinViaInviteLink,
  regenerateInviteLink,
} from "../controllers/groupController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", createGroup);
router.get("/join/:inviteCode", joinViaInviteLink);
router.put("/:id", updateGroupInfo);
router.post("/:id/members", addMembers);
router.delete("/:id/members/:userId", removeMember);
router.put("/:id/admins/:userId", promoteToAdmin);
router.delete("/:id/admins/:userId", demoteAdmin);
router.post("/:id/invite-link/regenerate", regenerateInviteLink);

export default router;
