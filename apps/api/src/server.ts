import { createApp } from "./app.js";
import { config } from "./config.js";
import { startNotificationScheduler } from "./notifications/scheduler.js";

const app = createApp();
startNotificationScheduler();

app.listen(config.port, () => {
  console.log(`API listening on port ${config.port}`);
});
