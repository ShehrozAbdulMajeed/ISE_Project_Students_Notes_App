import dotenv from "dotenv";
import type { Express } from "express";

// Load environment variables before starting the app or worker.
dotenv.config({ path: "../.env" });
dotenv.config();

async function startServer() {
  const appModule = await import("./app.js");
  const workerModule = await import("./workers/reminder.worker.js");

  const app = appModule.default as unknown as Express;
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  workerModule.startReminderWorker();
}

void startServer();