
import { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { unlink } from "node:fs/promises";
import prisma from "../config/database";
import {
  reserveStorage,
  commitStorageReservation,
  releaseStorageReservation,
} from "../services/storage-quota.service";
import { uploadToS3, deleteFromS3 } from "../services/file-storage.service";
import { validateFileContent } from "../utils/file-content-validation";

export async function uploadFileController(req: Request, res: Response) {
  const file = req.file;

  if (!req.user) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }

  if (!file) {
    return res.status(400).json({ success: false, message: "Please select a file." });
  }

  let reservationId: string | undefined;
  let storageKey: string | undefined;
  let uploadedToS3 = false;

let savedFileId: string | undefined;

  try {
    const valid = await validateFileContent(file.path, file.originalname, file.mimetype);

    if (!valid) {
      return res.status(400).json({ success: false, message: "File content is invalid or does not match its extension." });
    }

    const folderId = typeof req.body.folderId === "string" && req.body.folderId.trim()
      ? req.body.folderId.trim()
      : null;

    if (folderId) {
      const folder = await prisma.folder.findFirst({
        where: { id: folderId, userId: req.user.id },
      });

      if (!folder) {
        return res.status(404).json({ success: false, message: "Folder not found." });
      }
    }

    const reservation = await reserveStorage(req.user.id, BigInt(file.size));
    reservationId = reservation.id;

    storageKey = `users/${req.user.id}/files/${randomUUID()}`;

    await uploadToS3(
      storageKey,
      createReadStream(file.path),
      file.mimetype,
      file.size
    );
    uploadedToS3 = true;

   const savedFile = await prisma.file.create({
  data: {
    userId: req.user.id,
    folderId,
    originalName: file.originalname,
    storageKey,
    mimeType: file.mimetype,
    size: BigInt(file.size),
  },
});

savedFileId = savedFile.id;


await commitStorageReservation(reservation.id);

    return res.status(201).json({
      success: true,
      message: "File uploaded successfully.",
      data: {
        id: savedFile.id,
        originalName: savedFile.originalName,
        mimeType: savedFile.mimeType,
        size: savedFile.size.toString(),
        folderId: savedFile.folderId,
        createdAt: savedFile.createdAt,
      },
    });
  } catch (error) {

if (savedFileId) {
  await prisma.file.deleteMany({
    where: { id: savedFileId },
  }).catch((cleanupError) => {
    console.error("File metadata cleanup failed:", cleanupError);
  });
}



    if (uploadedToS3 && storageKey) {
      try {
        await deleteFromS3(storageKey);
        if (reservationId) await releaseStorageReservation(reservationId);
      } catch (cleanupError) {
        console.error("S3 cleanup failed; reservation retained:", cleanupError);
      }
    } else if (reservationId) {
      try {
        await releaseStorageReservation(reservationId);
      } catch (releaseError) {
        console.error("Reservation release failed:", releaseError);
      }
    }

    if (error instanceof Error && error.message === "STORAGE_QUOTA_EXCEEDED") {
      return res.status(413).json({ success: false, message: "Your 500 MiB storage quota would be exceeded." });
    }

    console.error("File upload failed:", error);
    return res.status(500).json({ success: false, message: "File upload failed." });
  } finally {
    await unlink(file.path).catch(() => undefined);
  }
}
