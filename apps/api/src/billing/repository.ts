import { pool } from "../db.js";
import type { SubscriptionStatus, SubscriptionTier } from "./types.js";

export async function getTenantSubscription(tenantId: string): Promise<{ tier: SubscriptionTier; status: SubscriptionStatus } | null> {
  const result = await pool.query(
    "SELECT tier, status FROM subscriptions WHERE tenant_id = $1 LIMIT 1",
    [tenantId]
  );
  return result.rows[0] ?? null;
}

export async function upsertTenantSubscription(input: {
  tenantId: string;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  currentPeriodEnd?: Date | null;
}): Promise<void> {
  await pool.query(
    `INSERT INTO subscriptions (tenant_id, stripe_customer_id, stripe_subscription_id, tier, status, current_period_end)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (tenant_id) DO UPDATE
     SET stripe_customer_id = EXCLUDED.stripe_customer_id,
         stripe_subscription_id = EXCLUDED.stripe_subscription_id,
         tier = EXCLUDED.tier,
         status = EXCLUDED.status,
         current_period_end = EXCLUDED.current_period_end`,
    [input.tenantId, input.stripeCustomerId ?? null, input.stripeSubscriptionId ?? null, input.tier, input.status, input.currentPeriodEnd ?? null]
  );
}

export async function isEventProcessed(stripeEventId: string): Promise<boolean> {
  const result = await pool.query("SELECT 1 FROM billing_events WHERE stripe_event_id = $1 LIMIT 1", [stripeEventId]);
  return result.rowCount > 0;
}

export async function recordBillingEvent(stripeEventId: string, eventType: string, payload: unknown): Promise<void> {
  await pool.query(
    "INSERT INTO billing_events (stripe_event_id, event_type, payload) VALUES ($1, $2, $3::jsonb) ON CONFLICT (stripe_event_id) DO NOTHING",
    [stripeEventId, eventType, JSON.stringify(payload)]
  );
}

export async function findTenantIdByCustomerId(customerId: string): Promise<string | null> {
  const result = await pool.query("SELECT tenant_id FROM subscriptions WHERE stripe_customer_id = $1 LIMIT 1", [customerId]);
  return result.rows[0]?.tenant_id ?? null;
}

