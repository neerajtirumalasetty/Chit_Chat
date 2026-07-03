import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

export const searchUsers = asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 1) {
    return res.status(200).json({ success: true, users: [] });
  }

  const regex = new RegExp(q.trim(), "i");
  const users = await User.find({
    _id: { $ne: req.user._id },
    $or: [{ username: regex }, { fullName: regex }, { email: regex }],
  })
    .select("fullName username email profilePic status lastSeen")
    .limit(20);

  res.status(200).json({ success: true, users });
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select(
    "fullName username profilePic bio status lastSeen"
  );
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  res.status(200).json({ success: true, user });
});

export const blockUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (targetId === String(req.user._id)) {
    res.status(400);
    throw new Error("You cannot block yourself");
  }

  const target = await User.findById(targetId);
  if (!target) {
    res.status(404);
    throw new Error("User not found");
  }

  await User.findByIdAndUpdate(req.user._id, { $addToSet: { blockedUsers: targetId } });
  res.status(200).json({ success: true, message: "User blocked" });
});

export const unblockUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $pull: { blockedUsers: req.params.id } });
  res.status(200).json({ success: true, message: "User unblocked" });
});

export const getBlockedUsers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "blockedUsers",
    "fullName username profilePic"
  );
  res.status(200).json({ success: true, blockedUsers: user.blockedUsers });
});
