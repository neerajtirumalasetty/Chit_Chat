import mongoose from "mongoose";

const reactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    emoji: { type: String, required: true },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
);

const mediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    type: {
      type: String,
      enum: ["image", "video", "audio", "document", "voice_note"],
      required: true,
    },
    fileName: { type: String },
    fileSize: { type: Number },
    duration: { type: Number }, // seconds, for audio/video/voice notes
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Plain text content. Empty string allowed when message is media-only.
    text: {
      type: String,
      default: "",
      maxlength: 5000,
    },

    media: [mediaSchema],

    // Reply-to support — references the original message
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    // Forwarding — tracks the original message + original sender for "Forwarded from X" UI
    forwardedFrom: {
      message: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
      originalSender: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    },

    reactions: [reactionSchema],

    // Per-recipient delivery/read tracking — needed for group chats where
    // "read by all" vs "read by some" matters, and for accurate read-receipt UI.
    deliveredTo: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        at: { type: Date, default: Date.now },
      },
    ],
    readBy: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        at: { type: Date, default: Date.now },
      },
    ],

    // Edit history — only the latest text is shown, but we keep a trail
    isEdited: { type: Boolean, default: false },
    editHistory: [
      {
        text: String,
        editedAt: { type: Date, default: Date.now },
      },
    ],

    // Soft-delete semantics:
    // - deletedFor: per-user "delete for me" (message still exists, just hidden from these users)
    // - isDeletedForEveryone: "delete for everyone" (content is cleared, tombstone shown instead)
    deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isDeletedForEveryone: { type: Boolean, default: false },

    isPinned: { type: Boolean, default: false },
    pinnedAt: { type: Date, default: null },

    isStarredBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

// Infinite scroll: fetch messages for a conversation, newest first, paginated by _id/createdAt
messageSchema.index({ conversation: 1, createdAt: -1 });

// Message search within a conversation (and could be scoped globally per user)
messageSchema.index({ text: "text" });

// Quickly find pinned messages in a conversation
messageSchema.index({ conversation: 1, isPinned: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
