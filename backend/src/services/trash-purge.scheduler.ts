import prisma from "../config/database";
import { deleteFromS3 } from "./file-storage.service";

const PURGE_INTERVAL_MS = 60 * 60 * 1000; // Every hour

let purgeRunning = false;

export function startTrashPurgeScheduler() {
  async function purgeExpiredFiles() {
    if (purgeRunning) return;
    purgeRunning = true;

    try {
      const expiredFiles = await prisma.file.findMany({
        where: {
          deletedAt: { not: null },
          purgeAt: { lte: new Date() },
        },
        take: 20,
        orderBy: { purgeAt: "asc" },
      });

      for (const file of expiredFiles) {
        try {
          // Delete from S3 first. Keep DB record if S3 fails.
          await deleteFromS3(file.storageKey);

          await prisma.$transaction(async (tx) => {
            const deleted = await tx.file.deleteMany({
              where: {
                id: file.id,
                deletedAt: { not: null },
                purgeAt: { lte: new Date() },
              },
            });

            if (deleted.count !== 1) return;

            await tx.storageUsage.updateMany({
              where: {
                userId: file.userId,
                usedBytes: { gte: file.size },
              },
              data: {
                usedBytes: { decrement: file.size },
              },
            });
          });

          console.log(`Purged expired file: ${file.id}`);
        } catch (error) {
          console.error(`Could not purge file ${file.id}:`, error);
        }
      }
    } catch (error) {
      console.error("Trash purge job failed:", error);
    } finally {
      purgeRunning = false;
    }
  }

  void purgeExpiredFiles();
  setInterval(() => void purgeExpiredFiles(), PURGE_INTERVAL_MS);

  console.log("Trash purge scheduler started (hourly).");
}