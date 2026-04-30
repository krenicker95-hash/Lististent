import jwt from "jsonwebtoken";
import { config } from "../config.js";
import type { AccessTokenClaims, RefreshTokenClaims } from "./types.js";

export function signAccessToken(claims: AccessTokenClaims): string {
  return jwt.sign(claims, config.jwtAccessSecret, { expiresIn: config.jwtAccessTtl });
}

export function signRefreshToken(claims: RefreshTokenClaims): string {
  return jwt.sign(claims, config.jwtRefreshSecret, { expiresIn: config.jwtRefreshTtl });
}

export function verifyAccessToken(token: string): AccessTokenClaims {
  return jwt.verify(token, config.jwtAccessSecret) as AccessTokenClaims;
}

export function verifyRefreshToken(token: string): RefreshTokenClaims {
  return jwt.verify(token, config.jwtRefreshSecret) as RefreshTokenClaims;
}

