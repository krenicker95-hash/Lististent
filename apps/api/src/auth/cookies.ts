import type { CookieOptions, Response } from "express";
import { config } from "../config.js";

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: config.authCookieSecure,
  sameSite: config.authCookieSameSite,
  domain: config.authCookieDomain,
  path: "/"
};

export function setAuthCookies(response: Response, accessToken: string, refreshToken: string): void {
  response.cookie("lt_access_token", accessToken, {
    ...baseCookieOptions,
    maxAge: 15 * 60 * 1000
  });
  response.cookie("lt_refresh_token", refreshToken, {
    ...baseCookieOptions,
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
}

export function clearAuthCookies(response: Response): void {
  response.clearCookie("lt_access_token", baseCookieOptions);
  response.clearCookie("lt_refresh_token", baseCookieOptions);
}

