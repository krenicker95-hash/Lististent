export type SubscriptionTier = "free" | "basic" | "pro";
export type SubscriptionStatus = "active" | "inactive" | "past_due" | "canceled" | "incomplete";

export const TIER_LIMITS: Record<SubscriptionTier, number> = {
  free: 20,
  basic: 200,
  pro: Number.POSITIVE_INFINITY
};

