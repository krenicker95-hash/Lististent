import type { NextFunction, Request, Response } from "express";
import crypto from "node:crypto";

type LogLevel = "info" | "warn" | "error";

export function log(level: LogLevel, message: string, meta: Record<string, unknown> = {}): void {
  const line = {
    service: "api",
    level,
    timestamp: new Date().toISOString(),
    message,
    ...meta
  };
  console.log(JSON.stringify(line));
}

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const requestId = crypto.randomUUID();
  const start = Date.now();
  res.setHeader("x-request-id", requestId);
  res.on("finish", () => {
    const durationMs = Date.now() - start;
    log("info", "request_completed", {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs,
      tenantId: req.auth?.tenantId ?? null
    });
  });
  next();
}

