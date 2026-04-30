import { z } from "zod";
import crypto from "node:crypto";
import { withTransaction } from "../db.js";
import { sendWelcomeEmail } from "../notifications/service.js";
import { hashPassword, hashToken, verifyPassword } from "./crypto.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "./jwt.js";
import {
  createRefreshSession,
  createTenantAndOwner,
  findUserAndTenantById,
  findUserByEmail,
  getRefreshSessionByHash,
  revokeSessionById,
  rotateRefreshSession,
  setLastLoginAt
} from "./repository.js";

const registerSchema = z.object({
  tenantName: z.string().min(2).max(100),
  tenantSlug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
  email: z.string().email(),
  password: z.string().min(10).max(128),
  displayName: z.string().min(1).max(100).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  tenantSlug: z.string().min(2).max(100).optional()
});

export class AuthError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function buildAuthResponse(payload: any) {
  return {
    user: {
      id: payload.id,
      email: payload.email,
      displayName: payload.display_name,
      role: payload.role,
      tenantId: payload.tenant_id
    },
    tenant: {
      id: payload.tenant_id,
      name: payload.tenant_name,
      slug: payload.tenant_slug
    }
  };
}

function refreshExpiryDate(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d;
}

export async function register(input: unknown) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) throw new AuthError("Invalid request payload.", 400);
  const data = parsed.data;

  const passwordHash = await hashPassword(data.password);
  const created = await createTenantAndOwner({
    tenantName: data.tenantName,
    tenantSlug: data.tenantSlug,
    email: data.email,
    displayName: data.displayName,
    passwordHash
  });

  const profile = await findUserAndTenantById(created.userId);
  if (!profile) throw new AuthError("Registration failed.", 500);

  const refreshSeed = crypto.randomUUID();
  const initialRefreshToken = signRefreshToken({
    sub: created.userId,
    sid: refreshSeed,
    tenantId: created.tenantId
  });
  const refreshTokenHash = hashToken(initialRefreshToken);

  const sessionId = await withTransaction(async (client) =>
    createRefreshSession(client, {
      tenantId: created.tenantId,
      userId: created.userId,
      tokenHash: refreshTokenHash,
      expiresAt: refreshExpiryDate()
    })
  );

  const refreshToken = signRefreshToken({
    sub: created.userId,
    sid: sessionId,
    tenantId: created.tenantId
  });
  const accessToken = signAccessToken({
    sub: created.userId,
    tenantId: created.tenantId,
    email: profile.email,
    role: profile.role
  });
  await sendWelcomeEmail({
    userId: created.userId,
    tenantId: created.tenantId,
    email: profile.email,
    displayName: profile.display_name,
    tenantName: profile.tenant_name
  });
  return { accessToken, refreshToken, body: buildAuthResponse(profile) };
}

export async function login(input: unknown) {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) throw new AuthError("Invalid request payload.", 400);
  const data = parsed.data;

  const user = await findUserByEmail(data.email, data.tenantSlug);
  if (!user) throw new AuthError("Invalid email or password.", 401);

  const ok = await verifyPassword(user.password_hash, data.password);
  if (!ok) throw new AuthError("Invalid email or password.", 401);

  const placeholder = signRefreshToken({ sub: user.id, sid: crypto.randomUUID(), tenantId: user.tenant_id });
  const tokenHash = hashToken(placeholder);
  const sessionId = await withTransaction(async (client) =>
    createRefreshSession(client, {
      tenantId: user.tenant_id,
      userId: user.id,
      tokenHash,
      expiresAt: refreshExpiryDate()
    })
  );
  await setLastLoginAt(user.id);

  const refreshToken = signRefreshToken({ sub: user.id, sid: sessionId, tenantId: user.tenant_id });
  const accessToken = signAccessToken({
    sub: user.id,
    tenantId: user.tenant_id,
    email: user.email,
    role: user.role
  });
  return { accessToken, refreshToken, body: buildAuthResponse(user) };
}

export async function refresh(refreshToken: string) {
  if (!refreshToken) throw new AuthError("Missing refresh token.", 401);
  const claims = verifyRefreshToken(refreshToken);
  const oldSession = await getRefreshSessionByHash(hashToken(refreshToken));
  if (!oldSession || oldSession.id !== claims.sid) throw new AuthError("Invalid refresh token.", 401);
  if (new Date(oldSession.expires_at).getTime() < Date.now()) throw new AuthError("Refresh token expired.", 401);

  const nextToken = signRefreshToken({ sub: claims.sub, sid: crypto.randomUUID(), tenantId: claims.tenantId });
  const nextHash = hashToken(nextToken);
  const newSessionId = await rotateRefreshSession({
    oldSessionId: oldSession.id,
    tenantId: claims.tenantId,
    userId: claims.sub,
    newTokenHash: nextHash,
    newExpiresAt: refreshExpiryDate()
  });
  const stableRefresh = signRefreshToken({ sub: claims.sub, sid: newSessionId, tenantId: claims.tenantId });

  const user = await findUserAndTenantById(claims.sub);
  if (!user) throw new AuthError("User not found.", 401);

  const accessToken = signAccessToken({
    sub: user.id,
    tenantId: user.tenant_id,
    email: user.email,
    role: user.role
  });
  return { accessToken, refreshToken: stableRefresh, body: buildAuthResponse(user) };
}

export async function logout(refreshToken: string | undefined) {
  if (!refreshToken) return;
  const session = await getRefreshSessionByHash(hashToken(refreshToken));
  if (!session) return;
  await revokeSessionById(session.id);
}

export async function me(userId: string) {
  const user = await findUserAndTenantById(userId);
  if (!user) throw new AuthError("Unauthorized.", 401);
  return buildAuthResponse(user);
}
