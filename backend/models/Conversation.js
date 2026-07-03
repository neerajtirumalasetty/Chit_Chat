import mongoose from "mongoose";
import crypto from "crypto";

const conversationSchema = new mongoose.Schema(
  {
    isGroup: {
      type: Boolean,
      default: false,
    },

    // Participants in the conversation (2 for 1-to-1, N for group)
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    // Group-specific fields (ignored for 1-to-1 chats)
    groupName: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    groupDescription: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    groupAvatar: {
      type: String,
      default: "",
    },
    admins: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    inviteCode: {
      type: String,
      unique: true,
      sparse: true, // only group chats have this; sparse avoids unique-null collisions
    },

    // Shared fields 
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },

    // Per-user settings (mute/archive/pin chat) keyed by userId.
    userSettings: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        mutedUntil: { type: Date, default: null }, // null = not muted
        isArchived: { type: Boolean, default: false },
        isPinned: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

// Common query: "all conversations for user X, sorted by recent activity"
conversationSchema.index({ participants: 1, lastMessageAt: -1 });

// Generate a unique invite code/link for group chats
conversationSchema.methods.generateInviteCode = function () {
  this.inviteCode = crypto.randomBytes(8).toString("hex");
  return this.inviteCode;
};

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
