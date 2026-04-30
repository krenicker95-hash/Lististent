import type { Request, Response } from "express";
import { BillingError, createCheckoutSession, handleWebhook } from "./service.js";

function handleError(error: unknown, res: Response): void {
  if (error instanceof BillingError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  res.status(500).json({ error: "Internal server error." });
}

export async function checkoutHandler(req: Request, res: Response): Promise<void> {
  try {
    if (!req.auth?.tenantId) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const tier = req.body?.tier;
    if (tier !== "basic" && tier !== "pro") {
      throw new BillingError("Tier must be basic or pro.", 400);
    }
    const session = await createCheckoutSession({
      tenantId: req.auth.tenantId,
      tier,
      successUrl: req.body?.successUrl,
      cancelUrl: req.body?.cancelUrl
    });
    res.status(200).json(session);
  } catch (error) {
    handleError(error, res);
  }
}

export async function webhookHandler(req: Request, res: Response): Promise<void> {
  try {
    const sig = req.headers["stripe-signature"];
    const signature = Array.isArray(sig) ? sig[0] : sig;
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body ?? "");
    const result = await handleWebhook(rawBody, signature);
    res.status(200).json(result);
  } catch (error) {
    handleError(error, res);
  }
}

