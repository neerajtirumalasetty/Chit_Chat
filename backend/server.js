import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import { createServer } from "http";

import connectDB from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import groupRoutes from "./routes/groupRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Security & Core Middleware 
app.use(helmet());

// CORS
// CLIENT_URL is a comma-separated list so you can whitelist multiple origins,
// e.g. "https://your-app.vercel.app,https://your-app-preview.vercel.app"
// In development, localhost:5173 is always allowed.
const getAllowedOrigins = () => {
  const raw = process.env.CLIENT_URL || "";
  const fromEnv = raw.split(",").map((o) => o.trim()).filter(Boolean);
  const devOrigins =
    process.env.NODE_ENV !== "production" ? ["http://localhost:5173"] : [];
  return [...new Set([...fromEnv, ...devOrigins])];
};

const corsOptions = {
  origin: (origin, callback) => {
    const allowed = getAllowedOrigins();
    // allow requests with no origin (e.g. Postman, curl, server-to-server)
    if (!origin || allowed.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked: origin ${origin} not in allowlist`));
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(mongoSanitize());

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Global rate limiter — prevents brute force / abuse
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many requests, please try again later.",
});
app.use("/api", apiLimiter);

// Health Check 
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chats", conversationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/notifications", notificationRoutes);

// Error Handling
app.use(notFound);
app.use(errorHandler);

// Socket.io
import { initSocket } from "./sockets/index.js";
const io = initSocket(httpServer);
app.set("io", io); 

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  httpServer.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
  });
};

// Render (and most PaaS platforms) send SIGTERM before force-killing the process.
// Close the HTTP server first so no new connections arrive, then close the DB
// connection cleanly. Without this, in-flight DB writes on redeploy can corrupt.
const gracefulShutdown = async (signal) => {
  console.log(`${signal} received — shutting down gracefully`);
  httpServer.close(async () => {
    await import("mongoose").then(({ default: mongoose }) => mongoose.connection.close(false));
    console.log("HTTP server and MongoDB connection closed");
    process.exit(0);
  });
  // Force-exit after 10s if something hangs during shutdown
  setTimeout(() => {
    console.error("Forced exit after 10s shutdown timeout");
    process.exit(1);
  }, 10_000);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

startServer();

export default app;
