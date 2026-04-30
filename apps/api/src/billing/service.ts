import Stripe from "stripe";
import { config } from "../config.js";
import { pool } from "../db.js";
import { findTenantIdByCustomerId, getTenantSubscription, isEventProcessed, recordBillingEvent, upsertTenantSubscription } from "./repository.js";
import type { SubscriptionStatus, SubscriptionTier } from "./types.js";

export const stripe = new Stripe(config.stripeSecretKey);

export class BillingError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function tierToPriceId(tier: "basic" | "pro"): string {
  return tier === "basic" ? config.stripePriceBasic : config.stripePricePro;
}

export async function createCheckoutSession(input: {
  tenantId: string;
  tier: "basic" | "pro";
  successUrl?: string;
  cancelUrl?: string;
}) {
  const existing = await pool.query("SELECT stripe_customer_id FROM subscriptions WHERE tenant_id = $1 LIMIT 1", [input.tenantId]);
  let customerId = existing.rows[0]?.stripe_customer_id as string | undefined;
  if (!customerId) {
    const customer = await stripe.customers.create({ metadata: { tenantId: input.tenantId } });
    customerId = customer.id;
    await upsertTenantSubscription({
      tenantId: input.tenantId,
      stripeCustomerId: customerId,
      tier: "free",
      status: "inactive"
    });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: tierToPriceId(input.tier), quantity: 1 }],
    success_url: input.successUrl ?? `${config.appBaseUrl}/billing/success`,
    cancel_url: input.cancelUrl ?? `${config.appBaseUrl}/billing/cancel`,
    metadata: { tenantId: input.tenantId, targetTier: input.tier }
  });
  return { id: session.id, url: session.url };
}

function mapStripeStatus(status: string): SubscriptionStatus {
  if (status === "active" || status === "trialing") return "active";
  if (status === "past_due") return "past_due";
  if (status === "canceled" || status === "unpaid") return "canceled";
  return "inactive";
}

function mapTierFromPriceId(priceId: string): SubscriptionTier {
  if (priceId === config.stripePriceBasic) return "basic";
  if (priceId === config.stripePricePro) return "pro";
  return "free";
}

export async function handleWebhook(rawBody: Buffer, signature: string | undefined) {
  if (!signature) throw new BillingError("Missing Stripe signature.", 400);
  const event = stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret);
  if (await isEventProcessed(event.id)) return { processed: true, duplicate: true };

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const sub = event.data.object as Stripe.Subscription;
    const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
    const tenantId = await findTenantIdByCustomerId(customerId);
    if (tenantId) {
      const priceId = sub.items.data[0]?.price?.id ?? "";
      await upsertTenantSubscription({
        tenantId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: sub.id,
        tier: mapTierFromPriceId(priceId),
        status: mapStripeStatus(sub.status),
        currentPeriodEnd: sub.current_period_end ? new Date(sub.current_period_end * 1000) : null
      });
    }
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const tenantId = session.metadata?.tenantId;
    const targetTier = (session.metadata?.targetTier as SubscriptionTier | undefined) ?? "free";
    const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
    if (tenantId && customerId) {
      await upsertTenantSubscription({
        tenantId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: typeof session.subscription === "string" ? session.subscription : null,
        tier: targetTier === "basic" || targetTier === "pro" ? targetTier : "free",
        status: "active"
      });
    }
  }

  if (event.type === "invoice.payment_failed") {
    const invoice = event.data.object as Stripe.Invoice;
    const customerId = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
    if (customerId) {
      const tenantId = await findTenantIdByCustomerId(customerId);
      const existing = tenantId ? await getTenantSubscription(tenantId) : null;
      if (tenantId && existing) {
        await upsertTenantSubscription({
          tenantId,
          stripeCustomerId: customerId,
          tier: existing.tier,
          status: "past_due"
        });
      }
    }
  }

  await recordBillingEvent(event.id, event.type, event.data.object);
  return { processed: true, duplicate: false };
}

