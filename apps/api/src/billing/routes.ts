import { Router } from "express";
import { requireAuth } from "../auth/middleware.js";
import { checkoutHandler } from "./controller.js";

export const billingRouter = Router();

billingRouter.post("/checkout", requireAuth, checkoutHandler);

