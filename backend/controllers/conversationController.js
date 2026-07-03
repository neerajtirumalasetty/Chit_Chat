import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import asyncHandler from "../utils/asyncHandler.js";

export const createOrGetDirectConversation = asyncHandler(async (req, res) => {
  const { userId } = req.body;
  if (!userId) {
    res.status(400);
    throw new Error("userId is required");
  }
  if (userId === String(req.user._id)) {
    res.status(400);
    throw new Error("Cannot start a conversation with yourself");
  }

  let conversation = await Conversation.findOne({
    isGroup: false,
    participants: { $all: [req.user._id, userId], $size: 2 },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      isGroup: false,
      participants: [req.user._id, userId],
    });
  }

  conversation = await conversation.populate(
    "participants",
    "fullName username profilePic status lastSeen"
  );

  res.status(200).json({ success: true, conversation });
});

export const getMyConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate("participants", "fullName username profilePic status lastSeen")
    .populate("lastMessage")
    .sort({ lastMessageAt: -1 });

  
  const withSettings = conversations.map((conv) => {
    const mySettings = conv.userSettings.find((s) => String(s.user) === String(req.user._id));
    const obj = conv.toObject();
    obj.mySettings = mySettings || { mutedUntil: null, isArchived: false, isPinned: false };
    delete obj.userSettings;
    return obj;
  });

  res.status(200).json({ success: true, conversations: withSettings });
});

export const getConversationById = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.user._id,
  }).populate("participants", "fullName username profilePic status lastSeen");

  if (!conversation) {
    res.status(404);
    throw new Error("Conversation not found");
  }

  res.status(200).json({ success: true, conversation });
});

// Updates the current user's personal settings (mute/archive/pin) for a conversation.
export const updateConversationSettings = asyncHandler(async (req, res) => {
  const { isMuted, muteDurationMinutes, isArchived, isPinned } = req.body;

  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.user._id,
  });
  if (!conversation) {
    res.status(404);
    throw new Error("Conversation not found");
  }

  let settings = conversation.userSettings.find((s) => String(s.user) === String(req.user._id));
  if (!settings) {
    settings = { user: req.user._id, mutedUntil: null, isArchived: false, isPinned: false };
    conversation.userSettings.push(settings);
    settings = conversation.userSettings[conversation.userSettings.length - 1];
  }

  if (isMuted === true) {
    settings.mutedUntil = muteDurationMinutes
      ? new Date(Date.now() + muteDurationMinutes * 60 * 1000)
      : new Date("2999-01-01"); // effectively "muted indefinitely"
  } else if (isMuted === false) {
    settings.mutedUntil = null;
  }
  if (isArchived !== undefined) settings.isArchived = isArchived;
  if (isPinned !== undefined) settings.isPinned = isPinned;

  await conversation.save();
  res.status(200).json({ success: true, settings });
});

// Powers the "media gallery" / "shared files" dashboard feature.
export const getConversationMedia = asyncHandler(async (req, res) => {
  const { type } = req.query; 
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.user._id,
  });
  if (!conversation) {
    res.status(404);
    throw new Error("Conversation not found");
  }

  const matchStage = {
    conversation: conversation._id,
    isDeletedForEveryone: false,
    media: { $exists: true, $not: { $size: 0 } },
  };

  const messages = await Message.find(matchStage).sort({ createdAt: -1 }).select("media sender createdAt");

  let allMedia = messages.flatMap((m) =>
    m.media.map((item) => ({ ...item.toObject(), sender: m.sender, sentAt: m.createdAt }))
  );

  if (type) {
    allMedia = allMedia.filter((m) => m.type === type);
  }

  res.status(200).json({ success: true, media: allMedia });
});
