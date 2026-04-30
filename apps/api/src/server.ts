import { createApp } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db.js";
import { log } from "./logging.js";
import { startNotificationScheduler } from "./notifications/scheduler.js";

const app = createApp();

async function assertStartupReadiness(): Promise<void> {
  const maxAttempts = 5;
  const backoffMs = 1500;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (error: any) {
      log("warn", "db_connect_retry", { attempt, maxAttempts, detail: String(error?.message ?? "unknown") });
      if (attempt === maxAttempts) {
        log("error", "db_connect_failed", { detail: String(error?.message ?? "unknown") });
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, backoffMs * attempt));
    }
  }
}

assertStartupReadiness()
  .then(() => {
    startNotificationScheduler();
    app.listen(config.port, () => {
      log("info", "api_started", { port: config.port });
    });
  })
  .catch(() => {
    process.exit(1);
  });
