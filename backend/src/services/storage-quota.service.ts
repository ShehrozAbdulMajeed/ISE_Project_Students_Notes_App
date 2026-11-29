import prisma from "../config/database";
import { StorageReservationStatus } from "@prisma/client";

const DEFAULT_QUOTA_BYTES = 500n * 1024n * 1024n;

export async function reserveStorage(userId: string, sizeBytes: bigint) {
  if (sizeBytes <= 0n) {
    throw new Error("INVALID_FILE_SIZE");
  }

  return prisma.$transaction(async (tx) => {
    const existingUsage = await tx.storageUsage.findUnique({
      where: { userId },
    });

    if (!existingUsage) {
      const existingFiles = await tx.file.aggregate({
        where: { userId },
        _sum: { size: true },
      });

      await tx.storageUsage.upsert({
        where: { userId },
        update: {},
        create: {
          userId,
          usedBytes: existingFiles._sum.size ?? 0n,
          quotaBytes: DEFAULT_QUOTA_BYTES,
        },
      });
    }

    const updatedRows = await tx.$queryRaw<{ id: string }[]>`
      UPDATE "StorageUsage"
      SET "reservedBytes" = "reservedBytes" + ${sizeBytes},
          "updatedAt" = NOW()
      WHERE "userId" = ${userId}::uuid
        AND "usedBytes" + "reservedBytes" + ${sizeBytes} <= "quotaBytes"
      RETURNING "id"
    `;

    if (updatedRows.length === 0) {
      throw new Error("STORAGE_QUOTA_EXCEEDED");
    }

    return tx.storageReservation.create({
      data: {
        userId,
        sizeBytes,
        status: StorageReservationStatus.RESERVED,
      },
    });
  });
}

export async function commitStorageReservation(reservationId: string) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.storageReservation.findFirst({
      where: {
        id: reservationId,
        status: StorageReservationStatus.RESERVED,
      },
    });

    if (!reservation) {
      throw new Error("RESERVATION_NOT_ACTIVE");
    }

    const updatedReservation = await tx.storageReservation.updateMany({
      where: {
        id: reservationId,
        status: StorageReservationStatus.RESERVED,
      },
      data: {
        status: StorageReservationStatus.COMMITTED,
      },
    });

    if (updatedReservation.count !== 1) {
      throw new Error("RESERVATION_NOT_ACTIVE");
    }

   const updatedUsage = await tx.storageUsage.updateMany({
  where: {
    userId: reservation.userId,
    reservedBytes: { gte: reservation.sizeBytes },
  },
  data: {
    reservedBytes: { decrement: reservation.sizeBytes },
    usedBytes: { increment: reservation.sizeBytes },
  },
});

if (updatedUsage.count !== 1) {
  throw new Error("STORAGE_USAGE_INCONSISTENT");
}
  });
}

export async function releaseStorageReservation(reservationId: string) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.storageReservation.findFirst({
      where: {
        id: reservationId,
        status: StorageReservationStatus.RESERVED,
      },
    });

    if (!reservation) {
      throw new Error("RESERVATION_NOT_ACTIVE");
    }

    const updatedReservation = await tx.storageReservation.updateMany({
      where: {
        id: reservationId,
        status: StorageReservationStatus.RESERVED,
      },
      data: {
        status: StorageReservationStatus.RELEASED,
      },
    });

    if (updatedReservation.count !== 1) {
      throw new Error("RESERVATION_NOT_ACTIVE");
    }

    const updatedUsage = await tx.storageUsage.updateMany({
      where: {
        userId: reservation.userId,
        reservedBytes: { gte: reservation.sizeBytes },
      },
      data: {
        reservedBytes: { decrement: reservation.sizeBytes },
      },
    });

    if (updatedUsage.count !== 1) {
      throw new Error("STORAGE_USAGE_INCONSISTENT");
    }
  });
}

export async function getStorageOverview(userId: string) {
  let usage = await prisma.storageUsage.findUnique({
    where: { userId },
  });

  if (!usage) {
    const existingFiles = await prisma.file.aggregate({
      where: { userId },
      _sum: { size: true },
    });

    await prisma.storageUsage.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        usedBytes: existingFiles._sum.size ?? 0n,
        quotaBytes: DEFAULT_QUOTA_BYTES,
      },
    });

    usage = await prisma.storageUsage.findUnique({
      where: { userId },
    });
  }

  if (!usage) {
    throw new Error("STORAGE_USAGE_NOT_FOUND");
  }

  const remainingBytes =
    usage.quotaBytes - usage.usedBytes - usage.reservedBytes;

  const availableBytes = remainingBytes > 0n ? remainingBytes : 0n;

  return {
    quotaBytes: usage.quotaBytes.toString(),
    usedBytes: usage.usedBytes.toString(),
    reservedBytes: usage.reservedBytes.toString(),
    availableBytes: availableBytes.toString(),
    warning: availableBytes * 100n < usage.quotaBytes * 15n,
  };
}