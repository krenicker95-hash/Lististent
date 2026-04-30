import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { checkReadiness } from "./health.js";
import { requestLogger } from "./logging.js";
import { authRouter } from "./auth/routes.js";
import { webhookHandler } from "./billing/controller.js";
import { billingRouter } from "./billing/routes.js";
import { uploadsRouter } from "./ingestion/routes.js";

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(requestLogger);
  app.post(`${config.apiBasePath}/billing/webhook`, express.raw({ type: "application/json" }), webhookHandler);
  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", (_req, res) =>
    res.json({
      status: "ok",
      service: "api",
      timestamp: new Date().toISOString()
    })
  );
  app.get("/health/ready", async (_req, res) => {
    const report = await checkReadiness(true);
    res.status(report.status === "ok" ? 200 : 503).json(report);
  });
  app.use(`${config.apiBasePath}/auth`, authRouter);
  app.use(`${config.apiBasePath}/uploads`, uploadsRouter);
  app.use(`${config.apiBasePath}/billing`, billingRouter);

  return app;
}
