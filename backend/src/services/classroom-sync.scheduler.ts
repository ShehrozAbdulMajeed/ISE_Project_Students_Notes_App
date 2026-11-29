
import cron from "node-cron";
import prisma from "../config/database";
import { importClassroomAssignments } from "./classroom-import.service";

let isSyncRunning = false;

export async function runClassroomSync() {
  if (isSyncRunning) {
    console.log("Classroom sync already running. Skipping.");
    return;
  }

  isSyncRunning = true;

  console.log("Starting Google Classroom sync...");

  try {
    const integrations = await prisma.classroomIntegration.findMany({
      where: { status: "CONNECTED" },
      select: { userId: true },
    });

    console.log(`Found ${integrations.length} connected accounts.`);

    for (const integration of integrations) {
      try {
        const result = await importClassroomAssignments(integration.userId);
        console.log(`Sync successful for ${integration.userId}:`, result);
      } catch (error) {
        console.error(
          `Sync failed for ${integration.userId}:`,
          error
        );
      }
    }
  } catch (error) {
    console.error("Could not retrieve Classroom integrations:", error);
  } finally {
    isSyncRunning = false;
  }
}

export function startClassroomSyncScheduler() {
  cron.schedule(
    "0 2 * * *",
    runClassroomSync,
    { timezone: "Asia/Karachi" }
  );

  console.log(
    "Daily Classroom sync scheduler started (2:00 AM Pakistan time)."
  );
}
