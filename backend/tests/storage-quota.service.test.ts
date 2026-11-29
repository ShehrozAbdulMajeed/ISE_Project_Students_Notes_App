
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, txMock } = vi.hoisted(() => {
  const tx = {
    storageUsage: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      updateMany: vi.fn(),
    },
    storageReservation: {
      create: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    file: {
      aggregate: vi.fn(),
    },
    $queryRaw: vi.fn(),
  };

  return {
    txMock: tx,
    prismaMock: {
      $transaction: vi.fn(),
    },
  };
});

vi.mock("../src/config/database", () => ({
  default: prismaMock,
}));

import {
  reserveStorage,
  commitStorageReservation,
  releaseStorageReservation,
} from "../src/services/storage-quota.service";

describe("Storage quota service", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    prismaMock.$transaction.mockImplementation(
      (callback: (tx: typeof txMock) => Promise<unknown>) =>
        callback(txMock)
    );

    txMock.storageUsage.findUnique.mockResolvedValue({
      userId: "user-1",
      usedBytes: 100n,
      reservedBytes: 0n,
      quotaBytes: 524288000n,
    });

    txMock.$queryRaw.mockResolvedValue([{ id: "usage-1" }]);

    txMock.storageReservation.create.mockResolvedValue({
      id: "reservation-1",
      userId: "user-1",
      sizeBytes: 100n,
      status: "RESERVED",
    });
  });

  describe("reserveStorage", () => {
    it("creates a reservation for a valid file size", async () => {
      const result = await reserveStorage("user-1", 100n);

      expect(result.id).toBe("reservation-1");
      expect(txMock.storageReservation.create).toHaveBeenCalledWith({
        data: {
          userId: "user-1",
          sizeBytes: 100n,
          status: "RESERVED",
        },
      });
    });

    it("rejects zero-byte files", async () => {
      await expect(
        reserveStorage("user-1", 0n)
      ).rejects.toThrow("INVALID_FILE_SIZE");

      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it("rejects negative file sizes", async () => {
      await expect(
        reserveStorage("user-1", -100n)
      ).rejects.toThrow("INVALID_FILE_SIZE");
    });

    it("rejects a reservation that exceeds the quota", async () => {
      txMock.$queryRaw.mockResolvedValue([]);

      await expect(
        reserveStorage("user-1", 524288001n)
      ).rejects.toThrow("STORAGE_QUOTA_EXCEEDED");

      expect(txMock.storageReservation.create).not.toHaveBeenCalled();
    });

    it("initializes usage for a user with existing files", async () => {
      txMock.storageUsage.findUnique.mockResolvedValue(null);
      txMock.file.aggregate.mockResolvedValue({
        _sum: { size: 200n },
      });

      await reserveStorage("user-1", 100n);

      expect(txMock.storageUsage.upsert).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        update: {},
        create: {
          userId: "user-1",
          usedBytes: 200n,
          quotaBytes: 524288000n,
        },
      });
    });
  });

  describe("commitStorageReservation", () => {
    it("moves reserved bytes into used storage", async () => {
      txMock.storageReservation.findFirst.mockResolvedValue({
        id: "reservation-1",
        userId: "user-1",
        sizeBytes: 100n,
        status: "RESERVED",
      });

      txMock.storageReservation.updateMany.mockResolvedValue({
        count: 1,
      });

      txMock.storageUsage.updateMany.mockResolvedValue({
        count: 1,
      });

      await expect(
        commitStorageReservation("reservation-1")
      ).resolves.toBeUndefined();

      expect(txMock.storageUsage.updateMany).toHaveBeenCalledWith({
        where: {
          userId: "user-1",
          reservedBytes: { gte: 100n },
        },
        data: {
          reservedBytes: { decrement: 100n },
          usedBytes: { increment: 100n },
        },
      });
    });

    it("rejects a reservation that is no longer active", async () => {
      txMock.storageReservation.findFirst.mockResolvedValue(null);

      await expect(
        commitStorageReservation("reservation-1")
      ).rejects.toThrow("RESERVATION_NOT_ACTIVE");

      expect(txMock.storageUsage.updateMany).not.toHaveBeenCalled();
    });

    it("rejects inconsistent storage accounting", async () => {
      txMock.storageReservation.findFirst.mockResolvedValue({
        id: "reservation-1",
        userId: "user-1",
        sizeBytes: 100n,
        status: "RESERVED",
      });

      txMock.storageReservation.updateMany.mockResolvedValue({
        count: 1,
      });

      txMock.storageUsage.updateMany.mockResolvedValue({
        count: 0,
      });

      await expect(
        commitStorageReservation("reservation-1")
      ).rejects.toThrow("STORAGE_USAGE_INCONSISTENT");
    });
  });

  describe("releaseStorageReservation", () => {
    it("releases reserved bytes without increasing used storage", async () => {
      txMock.storageReservation.findFirst.mockResolvedValue({
        id: "reservation-1",
        userId: "user-1",
        sizeBytes: 100n,
        status: "RESERVED",
      });

      txMock.storageReservation.updateMany.mockResolvedValue({
        count: 1,
      });

      txMock.storageUsage.updateMany.mockResolvedValue({
        count: 1,
      });

      await expect(
        releaseStorageReservation("reservation-1")
      ).resolves.toBeUndefined();

      expect(txMock.storageUsage.updateMany).toHaveBeenCalledWith({
        where: {
          userId: "user-1",
          reservedBytes: { gte: 100n },
        },
        data: {
          reservedBytes: { decrement: 100n },
        },
      });
    });

    it("rejects an already released reservation", async () => {
      txMock.storageReservation.findFirst.mockResolvedValue(null);

      await expect(
        releaseStorageReservation("reservation-1")
      ).rejects.toThrow("RESERVATION_NOT_ACTIVE");

      expect(txMock.storageUsage.updateMany).not.toHaveBeenCalled();
    });
  });
});
