import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import asyncHandler from "../utils/asyncHandler.js";
import { upload, resolveMediaType } from "../middleware/uploadMiddleware.js";
import {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  toCloudinaryResourceType,
} from "../services/cloudinaryService.js";
import { getIO } from "../sockets/index.js";
import { conversationRoom } from "../sockets/chatSocket.js";

export const uploadMessageMedia = upload.array("files", 5);

// Wraps getIO() so a REST request never fails just because the socket layer
// isn't running (e.g. isolated unit tests, or sockets temporarily down) —
// real-time delivery degrades gracefully instead of taking the API down with it.
const safeEmit = (room, event, payload) => {
  try {
    getIO().to(room).emit(event, payload);
  } catch {
    // Socket layer not initialized — REST operation still succeeded, just no live broadcast.
  }
};
const assertParticipant = async (conversationId, userId) => {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId,
  });
  if (!conversation) {
    const err = new Error("Conversation not found or access denied");
    err.statusCode = 404;
    throw err;
  }
  return conversation;
};

export const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, text, replyTo, voiceNote, clientId } = req.body;

  if (!conversationId) {
    res.status(400);
    throw new Error("conversationId is required");
  }
  if (!text && (!req.files || req.files.length === 0)) {
    res.status(400);
    throw new Error("Message must contain text or at least one attachment");
  }

  const conversation = await assertParticipant(conversationId, req.user._id);

  let media = [];
  if (req.files && req.files.length > 0) {
    media = await Promise.all(
      req.files.map(async (file) => {
        const mediaType =
          voiceNote === "true" ? "voice_note" : resolveMediaType(file.mimetype);
        const result = await uploadBufferToCloudinary(file.buffer, {
          folder: `chat-app/${conversationId}`,
          resourceType:
            toCloudinaryResourceType(mediaType) === "raw"
              ? "auto"
              : toCloudinaryResourceType(mediaType),
        });
        return {
          url: result.secure_url,
          publicId: result.public_id,
          type: mediaType,
          fileName: file.originalname,
          fileSize: file.size,
        };
      }),
    );
  }

  const message = await Message.create({
    conversation: conversationId,
    sender: req.user._id,
    text: text || "",
    media,
    replyTo: replyTo || null,
    deliveredTo: [{ user: req.user._id }], // sender has implicitly "received" their own message
  });

  conversation.lastMessage = message._id;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  const populated = await message.populate([
    { path: "sender", select: "fullName username profilePic" },
    { path: "replyTo", select: "text sender media" },
  ]);
  populated.clientId = clientId;

  res.status(201).json({ success: true, message: populated });
  safeEmit(conversationRoom(conversationId), "message:new", populated);
});

export const forwardMessage = asyncHandler(async (req, res) => {
  const { messageId, conversationIds } = req.body;
  if (
    !messageId ||
    !Array.isArray(conversationIds) ||
    conversationIds.length === 0
  ) {
    res.status(400);
    throw new Error(
      "messageId and at least one target conversationId are required",
    );
  }

  const original = await Message.findById(messageId);
  if (!original || original.isDeletedForEveryone) {
    res.status(404);
    throw new Error("Original message not found");
  }

  const forwarded = await Promise.all(
    conversationIds.map(async (convId) => {
      await assertParticipant(convId, req.user._id);
      const msg = await Message.create({
        conversation: convId,
        sender: req.user._id,
        text: original.text,
        media: original.media,
        forwardedFrom: {
          message: original._id,
          originalSender: original.sender,
        },
        deliveredTo: [{ user: req.user._id }],
      });
      await Conversation.findByIdAndUpdate(convId, {
        lastMessage: msg._id,
        lastMessageAt: new Date(),
      });
      return msg;
    }),
  );

  res.status(201).json({ success: true, messages: forwarded });
  forwarded.forEach((msg) =>
    safeEmit(conversationRoom(msg.conversation), "message:new", msg),
  );
});

export const getMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { before, limit = 30 } = req.query;

  await assertParticipant(conversationId, req.user._id);

  const query = {
    conversation: conversationId,
    deletedFor: { $ne: req.user._id },
  };
  if (before) {
    const cursor = await Message.findById(before).select("createdAt");
    if (cursor) query.createdAt = { $lt: cursor.createdAt };
  }

  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .limit(Number(limit))
    .populate("sender", "fullName username profilePic")
    .populate("replyTo", "text sender media")
    .populate("reactions.user", "fullName username");

  res
    .status(200)
    .json({
      success: true,
      messages: messages.reverse(),
      hasMore: messages.length === Number(limit),
    });
});

export const searchMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { q } = req.query;
  if (!q) {
    return res.status(200).json({ success: true, messages: [] });
  }

  await assertParticipant(conversationId, req.user._id);

  const messages = await Message.find({
    conversation: conversationId,
    deletedFor: { $ne: req.user._id },
    isDeletedForEveryone: false,
    $text: { $search: q },
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("sender", "fullName username profilePic");

  res.status(200).json({ success: true, messages });
});

export const editMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  const message = await Message.findById(req.params.id);

  if (!message) {
    res.status(404);
    throw new Error("Message not found");
  }
  if (String(message.sender) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only edit your own messages");
  }
  if (message.isDeletedForEveryone) {
    res.status(400);
    throw new Error("Cannot edit a deleted message");
  }

  message.editHistory.push({ text: message.text });
  message.text = text;
  message.isEdited = true;
  await message.save();

  res.status(200).json({ success: true, message });
  safeEmit(conversationRoom(message.conversation), "message:edited", message);
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const { mode = "me" } = req.query;
  const message = await Message.findById(req.params.id);

  if (!message) {
    res.status(404);
    throw new Error("Message not found");
  }

  if (mode === "everyone") {
    if (String(message.sender) !== String(req.user._id)) {
      res.status(403);
      throw new Error("Only the sender can delete a message for everyone");
    }
    // Clean up any uploaded media from Cloudinary before clearing the message
    await Promise.all(
      message.media.map((m) =>
        deleteFromCloudinary(
          m.publicId,
          toCloudinaryResourceType(m.type),
        ).catch(() => {}),
      ),
    );
    message.text = "";
    message.media = [];
    message.isDeletedForEveryone = true;
  } else {

    if (!message.deletedFor.some((id) => String(id) === String(req.user._id))) {
      message.deletedFor.push(req.user._id);
    }
  }

  await message.save();
  res.status(200).json({ success: true, message });
  safeEmit(conversationRoom(message.conversation), "message:deleted", {
    conversationId: String(message.conversation),
    messageId: message._id,
    mode,
    deletedBy: req.user._id,
  });
});

export const reactToMessage = asyncHandler(async (req, res) => {
  const { emoji } = req.body;
  if (!emoji) {
    res.status(400);
    throw new Error("emoji is required");
  }

  const message = await Message.findById(req.params.id);
  if (!message) {
    res.status(404);
    throw new Error("Message not found");
  }

  const existingIndex = message.reactions.findIndex(
    (r) => String(r.user) === String(req.user._id),
  );

  if (
    existingIndex !== -1 &&
    message.reactions[existingIndex].emoji === emoji
  ) {
    // Tapping the same emoji again removes the reaction (toggle behavior)
    message.reactions.splice(existingIndex, 1);
  } else if (existingIndex !== -1) {
    message.reactions[existingIndex].emoji = emoji;
  } else {
    message.reactions.push({ user: req.user._id, emoji });
  }

  await message.save();
  res.status(200).json({ success: true, reactions: message.reactions });
  safeEmit(conversationRoom(message.conversation), "message:reaction", {
    messageId: message._id,
    reactions: message.reactions,
  });
});

// @route   PUT /api/messages/:id/pin
// @access  Private
export const togglePinMessage = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) {
    res.status(404);
    throw new Error("Message not found");
  }

  message.isPinned = !message.isPinned;
  message.pinnedAt = message.isPinned ? new Date() : null;
  await message.save();

  res.status(200).json({ success: true, isPinned: message.isPinned });
});

// @route   PUT /api/messages/:id/star
// @access  Private
export const toggleStarMessage = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) {
    res.status(404);
    throw new Error("Message not found");
  }

  const idx = message.isStarredBy.findIndex(
    (id) => String(id) === String(req.user._id),
  );
  if (idx !== -1) {
    message.isStarredBy.splice(idx, 1);
  } else {
    message.isStarredBy.push(req.user._id);
  }
  await message.save();

  res.status(200).json({ success: true, isStarred: idx === -1 });
});

// @route   PUT /api/messages/:conversationId/read
// @access  Private
// Marks all unread messages in a conversation as read by the current user (bulk read receipt).
export const markConversationRead = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  await assertParticipant(conversationId, req.user._id);

  await Message.updateMany(
    {
      conversation: conversationId,
      "readBy.user": { $ne: req.user._id },
    },
    { $push: { readBy: { user: req.user._id, at: new Date() } } },
  );

  res.status(200).json({ success: true });
});
