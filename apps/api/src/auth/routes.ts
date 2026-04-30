import { Router } from "express";
import { loginHandler, logoutHandler, meHandler, refreshHandler, registerHandler } from "./controller.js";
import { requireAuth } from "./middleware.js";
import { authRateLimit } from "../rate-limit.js";

export const authRouter = Router();

authRouter.post("/register", authRateLimit, registerHandler);
authRouter.post("/login", authRateLimit, loginHandler);
authRouter.post("/refresh", authRateLimit, refreshHandler);
authRouter.post("/logout", logoutHandler);
authRouter.get("/me", requireAuth, meHandler);

