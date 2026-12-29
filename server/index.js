import "dotenv/config";
import dns from "dns";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import documentRoutes from "./routes/documents.js";
import memberRoutes from "./routes/members.js";
import alertRoutes from "./routes/alerts.js";
import verificationRoutes from "./routes/verification.js";
import eventRoutes from "./routes/events.js";

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Security & Middleware ───────────────────────────────────────────────────
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(cors({
  origin: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));
app.use(express.json({ limit: "50mb" }));

// Lightweight in-memory rate limiter for auth & verification endpoints
const rateLimitStore = new Map();
function createRateLimiter(maxRequests, windowMs) {
  return (req, res, next) => {
    const key = `${req.ip || req.socket?.remoteAddress || "unknown"}:${req.baseUrl}`;
    const now = Date.now();
    const entry = rateLimitStore.get(key);
    if (!entry || now - entry.windowStart > windowMs) {
      rateLimitStore.set(key, { count: 1, windowStart: now });
      return next();
    }
    entry.count += 1;
    if (entry.count > maxRequests) {
      return res.status(429).json({ error: "Too many requests. Please try again shortly." });
    }
    return next();
  };
}

const sensitiveLimiter = createRateLimiter(40, 60 * 1000);

// ─── MongoDB Connection (cached for serverless + standalone) ─────────────────
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/kudumba-vault";
if (!process.env.VERCEL && MONGODB_URI.startsWith("mongodb+srv://")) {
  // Work around local Windows DNS resolvers that refuse SRV queries for Atlas
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}
let connectionPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(MONGODB_URI).catch((err) => {
      connectionPromise = null;
      throw err;
    });
  }
  return connectionPromise;
}

// Ensure DB is connected before handling API routes (skip /api/health so health check stays fast)
app.use(async (req, _res, next) => {
  if (req.path === "/api/health") return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/auth", sensitiveLimiter, authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/members", memberRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/verification", sensitiveLimiter, verificationRoutes);
app.use("/api/events", eventRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === "production" ? "Internal server error" : (err.message || "Internal server error"),
  });
});

// Start HTTP server only when running standalone (not under Vercel serverless or node --test)
if (!process.env.VERCEL && !process.env.NODE_TEST_CONTEXT) {
  connectDB()
    .then(() => {
      console.log("✅ Connected to MongoDB");
      app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error("❌ MongoDB connection error:", err.message);
      process.exit(1);
    });
}

export default app;
