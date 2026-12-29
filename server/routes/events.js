import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { addSseClient, removeSseClient } from "../services/events.js";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === "production" ? (() => { throw new Error("JWT_SECRET must be set in production"); })() : "kudumba-vault-dev-jwt-secret");

// GET /api/events?token=<jwt> — Real-time Server-Sent Events stream
router.get("/", async (req, res) => {
  const token = req.query.token || (req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.split(" ")[1] : null);
  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  let decoded;
  try {
    decoded = jwt.verify(String(token), JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  const user = await User.findById(decoded.userId).select("familyId").catch(() => null);
  const userId = String(decoded.userId);
  const familyId = user?.familyId ? String(user.familyId) : null;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ userId, familyId, timestamp: new Date().toISOString() })}\n\n`);
  addSseClient(userId, familyId, res);

  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeSseClient(userId, familyId, res);
  });
});

export default router;
