import jwt from "jsonwebtoken";
import crypto from "crypto";

// Short-lived access token — sent in response body, stored in memory/state on client
export const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
  });
};

// Long-lived refresh token — stored in httpOnly cookie, used to mint new access tokens
export const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d",
  });
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

// Refresh tokens are hashed before being stored in the DB (defense in depth —
// if the DB leaks, raw refresh tokens aren't directly usable).
export const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// Cookie options for the refresh token cookie
export const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: "/api/auth", // only sent back to auth endpoints (refresh/logout)
};
