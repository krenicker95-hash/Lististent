import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "./jwt.js";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        tenantId: string;
      };
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const bearer = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.replace("Bearer ", "")
    : null;
  const token = bearer ?? req.cookies.lt_access_token;
  if (!token) {
    res.status(401).json({ error: "Unauthorized." });
    return;
  }
  try {
    const claims = verifyAccessToken(token);
    req.auth = { userId: claims.sub, tenantId: claims.tenantId };
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized." });
  }
}

