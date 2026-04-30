import cron from "node-cron";
import { config } from "../config.js";
import { findInactiveUsersForReengagement } from "./repository.js";
import { sendReengagementEmail } from "./service.js";

export function startNotificationScheduler(): void {
  cron.schedule(config.reengagementCron, async () => {
    try {
      const users = await findInactiveUsersForReengagement();
      for (const user of users) {
        await sendReengagementEmail({
          userId: user.user_id,
          tenantId: user.tenant_id,
          email: user.email,
          displayName: user.display_name
        });
      }
    } catch (error) {
      console.error("Re-engagement scheduler failed", error);
    }
  });
}

