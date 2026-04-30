import type { PoolClient } from "pg";
import { pool, withTransaction } from "../db.js";

export type DbUser = {
  id: string;
  tenant_id: string;
  email: string;
  password_hash: string;
  display_name: string | null;
  role: "owner" | "admin" | "member" | "viewer";
  is_active: boolean;
};

export async function createTenantAndOwner(params: {
  tenantName: string;
  tenantSlug: string;
  email: string;
  displayName?: string;
  passwordHash: string;
}): Promise<{ tenantId: string; userId: string }> {
  return withTransaction(async (client) => {
    const tenant = await client.query<{ id: string }>(
      "INSERT INTO tenants (name, slug) VALUES ($1, $2) RETURNING id",
      [params.tenantName, params.tenantSlug]
    );
    const user = await client.query<{ id: string }>(
      "INSERT INTO users (tenant_id, email, display_name, role, password_hash) VALUES ($1, $2, $3, 'owner', $4) RETURNING id",
      [tenant.rows[0].id, params.email, params.displayName ?? null, params.passwordHash]
    );
    return { tenantId: tenant.rows[0].id, userId: user.rows[0].id };
  });
}

export async function findUserByEmail(email: string, tenantSlug?: string): Promise<(DbUser & { tenant_name: string; tenant_slug: string }) | null> {
  const query = tenantSlug
    ? `SELECT u.*, t.name as tenant_name, t.slug as tenant_slug
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE lower(u.email) = lower($1) AND t.slug = $2 AND u.is_active = true AND t.is_active = true
       LIMIT 1`
    : `SELECT u.*, t.name as tenant_name, t.slug as tenant_slug
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE lower(u.email) = lower($1) AND u.is_active = true AND t.is_active = true
       ORDER BY u.created_at ASC LIMIT 1`;
  const values = tenantSlug ? [email, tenantSlug] : [email];
  const result = await pool.query(query, values);
  return result.rows[0] ?? null;
}

export async function createRefreshSession(client: PoolClient, input: {
  tenantId: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}): Promise<string> {
  const result = await client.query<{ id: string }>(
    `INSERT INTO auth_refresh_sessions (tenant_id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [input.tenantId, input.userId, input.tokenHash, input.expiresAt]
  );
  return result.rows[0].id;
}

export async function setLastLoginAt(userId: string): Promise<void> {
  await pool.query("UPDATE users SET last_login_at = now() WHERE id = $1", [userId]);
}

export async function getRefreshSessionByHash(tokenHash: string): Promise<any | null> {
  const result = await pool.query(
    `SELECT * FROM auth_refresh_sessions
     WHERE token_hash = $1 AND revoked_at IS NULL
     LIMIT 1`,
    [tokenHash]
  );
  return result.rows[0] ?? null;
}

export async function rotateRefreshSession(input: {
  oldSessionId: string;
  tenantId: string;
  userId: string;
  newTokenHash: string;
  newExpiresAt: Date;
}): Promise<string> {
  return withTransaction(async (client) => {
    const newSessionId = await createRefreshSession(client, {
      tenantId: input.tenantId,
      userId: input.userId,
      tokenHash: input.newTokenHash,
      expiresAt: input.newExpiresAt
    });
    await client.query(
      "UPDATE auth_refresh_sessions SET revoked_at = now(), replaced_by_session_id = $2 WHERE id = $1",
      [input.oldSessionId, newSessionId]
    );
    return newSessionId;
  });
}

export async function revokeSessionById(sessionId: string): Promise<void> {
  await pool.query("UPDATE auth_refresh_sessions SET revoked_at = now() WHERE id = $1", [sessionId]);
}

export async function findUserAndTenantById(userId: string): Promise<any | null> {
  const result = await pool.query(
    `SELECT u.id, u.email, u.display_name, u.role, u.tenant_id, t.name as tenant_name, t.slug as tenant_slug
     FROM users u JOIN tenants t ON t.id = u.tenant_id
     WHERE u.id = $1 AND u.is_active = true AND t.is_active = true
     LIMIT 1`,
    [userId]
  );
  return result.rows[0] ?? null;
}

