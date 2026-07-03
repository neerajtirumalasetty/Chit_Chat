import Conversation from "../models/Conversation.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getIO } from "../sockets/index.js";
import { conversationRoom, userRoom } from "../sockets/chatSocket.js";

const safeEmit = (room, event, payload) => {
  try {
    getIO().to(room).emit(event, payload);
  } catch {
  }
};

// when group membership changes mid-session so real-time delivery stays in sync.
const moveUserSockets = (userId, conversationId, action) => {
  try {
    const io = getIO();
    const sockets = [...io.sockets.sockets.values()].filter(
      (s) => s.user && String(s.user._id) === String(userId)
    );
    sockets.forEach((s) => (action === "join" ? s.join(conversationRoom(conversationId)) : s.leave(conversationRoom(conversationId))));
  } catch {
  }
};

const POPULATE_FIELDS = "fullName username profilePic status lastSeen";

const assertIsAdmin = (conversation, userId) => {
  const isAdmin = conversation.admins.some((id) => String(id) === String(userId));
  if (!isAdmin) {
    const err = new Error("Only group admins can perform this action");
    err.statusCode = 403;
    throw err;
  }
};

const assertIsMember = (conversation, userId) => {
  const isMember = conversation.participants.some((id) => String(id) === String(userId));
  if (!isMember) {
    const err = new Error("You are not a member of this group");
    err.statusCode = 403;
    throw err;
  }
};

export const createGroup = asyncHandler(async (req, res) => {
  const { groupName, participantIds, groupDescription } = req.body;

  if (!groupName || !Array.isArray(participantIds) || participantIds.length < 1) {
    res.status(400);
    throw new Error("groupName and at least one participant are required");
  }

  // Creator is always a participant + admin, even if not explicitly listed
  const uniqueParticipants = Array.from(
    new Set([String(req.user._id), ...participantIds.map(String)])
  );

  const conversation = await Conversation.create({
    isGroup: true,
    groupName,
    groupDescription: groupDescription || "",
    participants: uniqueParticipants,
    admins: [req.user._id],
    createdBy: req.user._id,
  });
  conversation.generateInviteCode();
  await conversation.save();

  await conversation.populate("participants", POPULATE_FIELDS);
  res.status(201).json({ success: true, conversation });
});

export const updateGroupInfo = asyncHandler(async (req, res) => {
  const { groupName, groupDescription, groupAvatar } = req.body;

  const conversation = await Conversation.findOne({ _id: req.params.id, isGroup: true });
  if (!conversation) {
    res.status(404);
    throw new Error("Group not found");
  }
  assertIsAdmin(conversation, req.user._id);

  if (groupName !== undefined) conversation.groupName = groupName;
  if (groupDescription !== undefined) conversation.groupDescription = groupDescription;
  if (groupAvatar !== undefined) conversation.groupAvatar = groupAvatar;

  await conversation.save();
  res.status(200).json({ success: true, conversation });
});

export const addMembers = asyncHandler(async (req, res) => {
  const { userIds } = req.body;
  if (!Array.isArray(userIds) || userIds.length === 0) {
    res.status(400);
    throw new Error("userIds array is required");
  }

  const conversation = await Conversation.findOne({ _id: req.params.id, isGroup: true });
  if (!conversation) {
    res.status(404);
    throw new Error("Group not found");
  }
  assertIsAdmin(conversation, req.user._id);

  const newIds = userIds.filter(
    (id) => !conversation.participants.some((p) => String(p) === String(id))
  );
  conversation.participants.push(...newIds);
  await conversation.save();
  await conversation.populate("participants", POPULATE_FIELDS);

  newIds.forEach((id) => {
    moveUserSockets(id, conversation._id, "join");
    safeEmit(userRoom(id), "group:added", { conversation });
  });
  safeEmit(conversationRoom(conversation._id), "group:members-added", { newIds, conversation });

  res.status(200).json({ success: true, conversation });
});

// (admin only, or self-removal i.e. "leave group")
export const removeMember = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;

  const conversation = await Conversation.findOne({ _id: id, isGroup: true });
  if (!conversation) {
    res.status(404);
    throw new Error("Group not found");
  }

  const isSelfRemoval = String(userId) === String(req.user._id);
  if (!isSelfRemoval) {
    assertIsAdmin(conversation, req.user._id);
  }

  conversation.participants = conversation.participants.filter(
    (p) => String(p) !== String(userId)
  );
  conversation.admins = conversation.admins.filter((a) => String(a) !== String(userId));

  // If removing the last admin while members remain, promote the earliest remaining member
  if (conversation.admins.length === 0 && conversation.participants.length > 0) {
    conversation.admins.push(conversation.participants[0]);
  }

  await conversation.save();

  moveUserSockets(userId, conversation._id, "leave");
  safeEmit(userRoom(userId), "group:removed", { conversationId: conversation._id });
  safeEmit(conversationRoom(conversation._id), "group:member-removed", {
    userId,
    removedBy: req.user._id,
  });

  res.status(200).json({ success: true, conversation });
});

// access  Private (admin only) — promote a member to admin
export const promoteToAdmin = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;

  const conversation = await Conversation.findOne({ _id: id, isGroup: true });
  if (!conversation) {
    res.status(404);
    throw new Error("Group not found");
  }
  assertIsAdmin(conversation, req.user._id);
  assertIsMember(conversation, userId);

  if (!conversation.admins.some((a) => String(a) === String(userId))) {
    conversation.admins.push(userId);
    await conversation.save();
  }

  res.status(200).json({ success: true, admins: conversation.admins });
});


export const demoteAdmin = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;

  const conversation = await Conversation.findOne({ _id: id, isGroup: true });
  if (!conversation) {
    res.status(404);
    throw new Error("Group not found");
  }
  assertIsAdmin(conversation, req.user._id);

  if (conversation.admins.length === 1 && String(conversation.admins[0]) === String(userId)) {
    res.status(400);
    throw new Error("Cannot demote the last remaining admin");
  }

  conversation.admins = conversation.admins.filter((a) => String(a) !== String(userId));
  await conversation.save();

  res.status(200).json({ success: true, admins: conversation.admins });
});

export const joinViaInviteLink = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({
    inviteCode: req.params.inviteCode,
    isGroup: true,
  });
  if (!conversation) {
    res.status(404);
    throw new Error("Invalid or expired invite link");
  }

  if (!conversation.participants.some((p) => String(p) === String(req.user._id))) {
    conversation.participants.push(req.user._id);
    await conversation.save();
  }

  await conversation.populate("participants", POPULATE_FIELDS);
  res.status(200).json({ success: true, conversation });
});

export const regenerateInviteLink = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({ _id: req.params.id, isGroup: true });
  if (!conversation) {
    res.status(404);
    throw new Error("Group not found");
  }
  assertIsAdmin(conversation, req.user._id);

  conversation.generateInviteCode();
  await conversation.save();

  res.status(200).json({ success: true, inviteCode: conversation.inviteCode });
});
