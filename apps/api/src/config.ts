import dotenv from "dotenv";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  apiBasePath: process.env.API_BASE_PATH ?? "/api/v1",
  jwtAccessSecret: required("JWT_ACCESS_SECRET"),
  jwtRefreshSecret: required("JWT_REFRESH_SECRET"),
  jwtAccessTtl: process.env.JWT_ACCESS_TTL ?? "15m",
  jwtRefreshTtl: process.env.JWT_REFRESH_TTL ?? "30d",
  authCookieDomain: process.env.AUTH_COOKIE_DOMAIN,
  authCookieSecure: (process.env.AUTH_COOKIE_SECURE ?? "false") === "true",
  authCookieSameSite: (process.env.AUTH_COOKIE_SAMESITE ?? "lax") as "lax" | "strict" | "none",
  rateLimitWindowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS ?? 60000),
  rateLimitMaxAttempts: Number(process.env.AUTH_RATE_LIMIT_MAX_ATTEMPTS ?? 20),
  argon2MemoryCost: Number(process.env.ARGON2_MEMORY_COST ?? 19456),
  argon2TimeCost: Number(process.env.ARGON2_TIME_COST ?? 2),
  argon2Parallelism: Number(process.env.ARGON2_PARALLELISM ?? 1),
  appBaseUrl: process.env.APP_BASE_URL ?? "http://localhost:5173",
  stripeSecretKey: required("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: required("STRIPE_WEBHOOK_SECRET"),
  stripePriceBasic: required("STRIPE_PRICE_BASIC"),
  stripePricePro: required("STRIPE_PRICE_PRO"),
  emailProviderMode: process.env.EMAIL_PROVIDER_MODE ?? "mock",
  emailFrom: required("EMAIL_FROM"),
  quickStartUrl: process.env.QUICK_START_URL ?? `${process.env.APP_BASE_URL ?? "http://localhost:5173"}/quick-start`,
  appDashboardUrl: process.env.APP_DASHBOARD_URL ?? `${process.env.APP_BASE_URL ?? "http://localhost:5173"}/dashboard`,
  reengagementCron: process.env.REENGAGEMENT_CRON ?? "0 9 * * *"
};
