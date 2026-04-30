import { getTenantSubscription } from "./repository.js";
import { TIER_LIMITS, type SubscriptionTier } from "./types.js";

export async function resolveTenantTier(tenantId: string): Promise<SubscriptionTier> {
  const sub = await getTenantSubscription(tenantId);
  if (!sub) return "free";
  if (sub.status !== "active") return "free";
  if (sub.tier === "basic" || sub.tier === "pro") return sub.tier;
  return "free";
}

export function getTierLimit(tier: SubscriptionTier): number {
  return TIER_LIMITS[tier];
}

