import { pool } from "../db.js";

export async function recordNotification(params: {
  tenantId: string;
  userId: string;
  notificationType: "welcome" | "audit_complete" | "reengagement";
  dedupeKey: string;
  payload: unknown;
}): Promise<boolean> {
  const result = await pool.query(
    `INSERT INTO user_notifications (tenant_id, user_id, notification_type, dedupe_key, payload)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     ON CONFLICT (dedupe_key) DO NOTHING`,
    [params.tenantId, params.userId, params.notificationType, params.dedupeKey, JSON.stringify(params.payload)]
  );
  return result.rowCount > 0;
}

export async function findInactiveUsersForReengagement(): Promise<Array<{ user_id: string; tenant_id: string; email: string; display_name: string | null }>> {
  const result = await pool.query(
    `SELECT u.id as user_id, u.tenant_id, u.email, u.display_name
     FROM users u
     JOIN tenants t ON t.id = u.tenant_id
     WHERE u.is_active = true
       AND t.is_active = true
       AND u.last_login_at IS NOT NULL
       AND u.last_login_at <= now() - interval '30 days'`
  );
  return result.rows;
}

