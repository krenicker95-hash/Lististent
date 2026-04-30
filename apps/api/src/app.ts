import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { authRouter } from "./auth/routes.js";
import { webhookHandler } from "./billing/controller.js";
import { billingRouter } from "./billing/routes.js";
import { uploadsRouter } from "./ingestion/routes.js";

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.post(`${config.apiBasePath}/billing/webhook`, express.raw({ type: "application/json" }), webhookHandler);
  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use(`${config.apiBasePath}/auth`, authRouter);
  app.use(`${config.apiBasePath}/uploads`, uploadsRouter);
  app.use(`${config.apiBasePath}/billing`, billingRouter);

  return app;
}
