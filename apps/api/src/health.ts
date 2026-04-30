import { pool } from "./db.js";

export type ReadinessReport = {
  status: "ok" | "degraded";
  service: "api";
  checks: {
    db: { ok: boolean; detail?: string };
    config: { ok: boolean; detail?: string };
  };
  timestamp: string;
};

export async function checkReadiness(configOk: boolean): Promise<ReadinessReport> {
  let dbOk = true;
  let dbDetail: string | undefined;
  try {
    await pool.query("SELECT 1");
  } catch (error: any) {
    dbOk = false;
    dbDetail = String(error?.message ?? "Database check failed.");
  }

  const checks = {
    db: { ok: dbOk, ...(dbDetail ? { detail: dbDetail } : {}) },
    config: { ok: configOk }
  };

  return {
    status: dbOk && configOk ? "ok" : "degraded",
    service: "api",
    checks,
    timestamp: new Date().toISOString()
  };
}

