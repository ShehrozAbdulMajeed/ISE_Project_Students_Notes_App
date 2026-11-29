import { Request, Response } from "express";
import prisma from "../config/database";
import { deleteFromS3 } from "../services/file-storage.service";

// Move a file into Trash for 7 days.
export async function moveFileToTrashController(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const result = await prisma.file.updateMany({
      where: {
        id: String(req.params.id),
        userId: req.user.id,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
        purgeAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    if (result.count === 0) {
      return res.status(404).json({ success: false, message: "File not found." });
    }

    return res.status(200).json({
      success: true,
      message: "File moved to Trash. It will be permanently deleted after 7 days.",
    });
  } catch (error) {
    console.error("Move file to Trash error:", error);
    return res.status(500).json({ success: false, message: "Could not move file to Trash." });
  }
}

// List files in Trash.
export async function getTrashController(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const files = await prisma.file.findMany({
      where: {
        userId: req.user.id,
        deletedAt: { not: null },
      },
      orderBy: { deletedAt: "desc" },
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        size: true,
        deletedAt: true,
        purgeAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      total: files.length,
      data: files.map((file) => ({
        ...file,
        size: file.size.toString(),
      })),
    });
  } catch (error) {
    console.error("Get Trash error:", error);
    return res.status(500).json({ success: false, message: "Could not retrieve Trash." });
  }
}

// Restore a file from Trash.
export async function restoreFileController(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const file = await prisma.file.findFirst({
      where: {
        id: String(req.params.id),
        userId: req.user.id,
        deletedAt: { not: null },
      },
      select: { id: true, folderId: true },
    });

    if (!file) {
      return res.status(404).json({ success: false, message: "Trashed file not found." });
    }

    // If the original folder no longer exists, restore to the root.
    let folderId: string | null = null;

    if (file.folderId) {
      const folder = await prisma.folder.findFirst({
        where: { id: file.folderId, userId: req.user.id },
        select: { id: true },
      });

      folderId = folder?.id ?? null;
    }

    const result = await prisma.file.updateMany({
      where: {
        id: file.id,
        userId: req.user.id,
        deletedAt: { not: null },
      },
      data: {
        deletedAt: null,
        purgeAt: null,
        folderId,
      },
    });

    if (result.count === 0) {
      return res.status(409).json({ success: false, message: "File could not be restored." });
    }

    return res.status(200).json({
      success: true,
      message: "File restored successfully.",
    });
  } catch (error) {
    console.error("Restore file error:", error);
    return res.status(500).json({ success: false, message: "Could not restore file." });
  }
}

// Permanently delete a file after its 7-day retention period.
export async function permanentlyDeleteFileController(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const file = await prisma.file.findFirst({
      where: {
        id: String(req.params.id),
        userId: req.user.id,
        deletedAt: { not: null },
        purgeAt: { lte: new Date() },
      },
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found or its 7-day retention period has not expired.",
      });
    }

    // Delete the S3 object before removing its database record.
    await deleteFromS3(file.storageKey);

    await prisma.$transaction(async (tx) => {
      const deleted = await tx.file.deleteMany({
        where: {
          id: file.id,
          userId: req.user!.id,
          deletedAt: { not: null },
          purgeAt: { lte: new Date() },
        },
      });

      if (deleted.count !== 1) {
        throw new Error("FILE_DELETE_CONFLICT");
      }

      const usage = await tx.storageUsage.updateMany({
        where: {
          userId: req.user!.id,
          usedBytes: { gte: file.size },
        },
        data: {
          usedBytes: { decrement: file.size },
        },
      });

      if (usage.count !== 1) {
        throw new Error("STORAGE_USAGE_INCONSISTENT");
      }
    });

    return res.status(200).json({
      success: true,
      message: "File permanently deleted.",
    });
  } catch (error) {
    console.error("Permanent file deletion error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not permanently delete file.",
    });
  }
}