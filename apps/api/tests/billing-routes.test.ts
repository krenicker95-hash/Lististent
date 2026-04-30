import { describe, expect, it } from "vitest";
import { billingRouter } from "../src/billing/routes.js";

describe("billing routes", () => {
  it("exposes checkout endpoint", () => {
    const hasCheckout = billingRouter.stack.some(
      (layer: any) => layer?.route?.path === "/checkout" && layer.route.methods.post
    );
    expect(hasCheckout).toBe(true);
  });
});

