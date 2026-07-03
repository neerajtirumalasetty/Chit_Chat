import { verifyAccessToken } from "../utils/tokenUtils.js";
import User from "../models/User.js";

export const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("Authentication required: no token provided"));
    }

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.userId);
    if (!user) {
      return next(new Error("Authentication failed: user no longer exists"));
    }

    socket.user = user;
    next();
  } catch (err) {
    next(new Error("Authentication failed: invalid or expired token"));
  }
};
