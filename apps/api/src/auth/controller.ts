import type { Request, Response } from "express";
import { clearAuthCookies, setAuthCookies } from "./cookies.js";
import { AuthError, login, logout, me, refresh, register } from "./service.js";

function handleError(error: unknown, res: Response): void {
  if (error instanceof AuthError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  res.status(500).json({ error: "Internal server error." });
}

export async function registerHandler(req: Request, res: Response): Promise<void> {
  try {
    const result = await register(req.body);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.status(201).json(result.body);
  } catch (error) {
    handleError(error, res);
  }
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  try {
    const result = await login(req.body);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.status(200).json(result.body);
  } catch (error) {
    handleError(error, res);
  }
}

export async function refreshHandler(req: Request, res: Response): Promise<void> {
  try {
    const token = req.cookies.lt_refresh_token;
    const result = await refresh(token);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.status(200).json(result.body);
  } catch (error) {
    handleError(error, res);
  }
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  try {
    await logout(req.cookies.lt_refresh_token);
    clearAuthCookies(res);
    res.status(204).send();
  } catch (error) {
    handleError(error, res);
  }
}

export async function meHandler(req: Request, res: Response): Promise<void> {
  try {
    if (!req.auth?.userId) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const body = await me(req.auth.userId);
    res.status(200).json(body);
  } catch (error) {
    handleError(error, res);
  }
}

