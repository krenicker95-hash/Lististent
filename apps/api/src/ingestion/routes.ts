import { Router } from "express";
import { requireAuth } from "../auth/middleware.js";
import { authRateLimit } from "../rate-limit.js";
import { getUploadStatusHandler, uploadCsvHandler } from "./controller.js";

export const uploadsRouter = Router();

uploadsRouter.post("/", requireAuth, authRateLimit, uploadCsvHandler);
uploadsRouter.get("/:uploadId", requireAuth, getUploadStatusHandler);

