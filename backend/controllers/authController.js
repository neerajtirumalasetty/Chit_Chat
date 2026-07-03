import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshCookieOptions,
} from "../utils/tokenUtils.js";

const issueTokens = async (res, user) => {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  user.refreshTokens.push(hashToken(refreshToken));
  if (user.refreshTokens.length > 5) {
    user.refreshTokens = user.refreshTokens.slice(-5);
  }
  await user.save({ validateBeforeSave: false });

  res.cookie("refreshToken", refreshToken, refreshCookieOptions);
  return accessToken;
};

export const register = asyncHandler(async (req, res) => {
  const { fullName, username, email, password } = req.body;

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    res.status(400);
    throw new Error(
      existing.email === email ? "Email already in use" : "Username already taken"
    );
  }

  const user = await User.create({ fullName, username, email, password });

  const accessToken = await issueTokens(res, user);

  res.status(201).json({
    success: true,
    user: user.toSafeObject(),
    accessToken,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password +refreshTokens");
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  user.status = "online";
  const accessToken = await issueTokens(res, user);

  res.status(200).json({
    success: true,
    user: user.toSafeObject(),
    accessToken,
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) {
    res.status(401);
    throw new Error("No refresh token provided");
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    res.status(401);
    throw new Error("Invalid or expired refresh token");
  }

  const user = await User.findById(decoded.userId).select("+refreshTokens");
  const hashedIncoming = hashToken(token);

  if (!user || !user.refreshTokens.includes(hashedIncoming)) {
    res.status(401);
    throw new Error("Refresh token not recognized — please log in again");
  }

  user.refreshTokens = user.refreshTokens.filter((t) => t !== hashedIncoming);
  const accessToken = await issueTokens(res, user);

  res.status(200).json({ success: true, accessToken });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;

  if (token) {
    const hashedIncoming = hashToken(token);
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { refreshTokens: hashedIncoming },
    });
  }

  await User.findByIdAndUpdate(req.user._id, {
    status: "offline",
    lastSeen: new Date(),
  });

  res.clearCookie("refreshToken", { path: "/api/auth" });
  res.status(200).json({ success: true, message: "Logged out successfully" });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user.toSafeObject() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, bio } = req.body;

  if (fullName !== undefined) req.user.fullName = fullName;
  if (bio !== undefined) req.user.bio = bio;

  await req.user.save();
  res.status(200).json({ success: true, user: req.user.toSafeObject() });
});

export const updateProfilePic = asyncHandler(async (req, res) => {
  const { profilePicUrl } = req.body;
  if (!profilePicUrl) {
    res.status(400);
    throw new Error("profilePicUrl is required");
  }
  req.user.profilePic = profilePicUrl;
  await req.user.save();
  res.status(200).json({ success: true, user: req.user.toSafeObject() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+password +refreshTokens");
  if (!(await user.comparePassword(currentPassword))) {
    res.status(401);
    throw new Error("Current password is incorrect");
  }

  user.password = newPassword;
  user.refreshTokens = [];
  await user.save();

  res.clearCookie("refreshToken", { path: "/api/auth" });
  res.status(200).json({
    success: true,
    message: "Password changed successfully. Please log in again.",
  });
});
