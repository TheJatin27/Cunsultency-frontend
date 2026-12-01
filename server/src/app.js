
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";

import chatRoutes from "./routes/chat.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import { verifyFirebaseToken } from "./middleware/auth.middleware.js";

dotenv.config();

const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://labourforge.co.in",
  "https://www.labourforge.co.in",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(helmet());

app.use(
  express.json({
    limit: "20kb",
  })
);

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

// Separate chat rate limiter
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Chat limit reached. Please try again later.",
  },
});

// Protected AI chat endpoint
app.use(
  "/api/chat",
  chatLimiter,
  verifyFirebaseToken,
  chatRoutes
);

// Protected conversation history endpoints
app.use(
  "/api/conversations",
  verifyFirebaseToken,
  conversationRoutes
);

// Public health endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LabourForge AI server is running.",
  });
});

// Public root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LabourForge AI API",
  });
});

// Error handler
app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  if (error.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`LabourForge AI server running on port ${PORT}`);
});
