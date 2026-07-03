import asyncHandler from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/tokenUtils.js";
import User from "../models/User.js";

// Verifies the access token from the Authorization header
export const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("Not authorized, no token provided");
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    res.status(401);
    throw new Error(
      err.name === "TokenExpiredError" ? "Access token expired" : "Invalid access token"
    );
  }

  const user = await User.findById(decoded.userId);
  if (!user) {
    res.status(401);
    throw new Error("User belonging to this token no longer exists");
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    try {
      const decoded = verifyAccessToken(token);
      req.user = await User.findById(decoded.userId);
    } catch {
    }
  }
  next();
});
