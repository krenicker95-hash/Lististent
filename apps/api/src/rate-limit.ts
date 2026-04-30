import type { NextFunction, Request, Response } from "express";
import { config } from "./config.js";

const buckets = new Map<string, { count: number; resetAt: number }>();

export function authRateLimit(req: Request, res: Response, next: NextFunction): void {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now > current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + config.rateLimitWindowMs });
    next();
    return;
  }
  if (current.count >= config.rateLimitMaxAttempts) {
    res.status(429).json({ error: "Too many requests. Please try again later." });
    return;
  }
  current.count += 1;
  next();
}

