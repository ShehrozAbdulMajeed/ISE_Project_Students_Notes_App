
import { Router } from "express";
import multer from "multer";
import upload from "../middleware/upload";
import { authenticate } from "../middleware/auth.middleware";
import prisma from "../config/database";
import {
  saveFile,
  deleteFile,
  getFileStream,
} from "../services/file-storage.service";

const router = Router();

router.post(
  "/upload",
  authenticate,
  (req, res, next) => {
    upload.single("file")(req, res, (error) => {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          res.status(413).json({
            success: false,
            message: "File exceeds the maximum upload size of 500 MB.",
          });
          return;
        }

        res.status(400).json({
          success: false,
          message: error.message,
        });
        return;
      }

      if (error) {
        res.status(400).json({
          success: false,
          message: error.message,
        });
        return;
      }

      next();
    });
  },
  async (req, res) => {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Please select a file to upload.",
      });
      return;
    }

    let storageKey: string | undefined;

    try {
      const userId = req.user!.id;

      const storedFile = await saveFile(userId, req.file.buffer);
      storageKey = storedFile.storageKey;

      const savedFile = await prisma.file.create({
        data: {
          userId,
          originalName: req.file.originalname,
          storageKey,
          mimeType: req.file.mimetype,
          size: BigInt(req.file.size),
        },
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          size: true,
          createdAt: true,
        },
      });

      return res.status(201).json({
        success: true,
        message: "File uploaded and saved successfully.",
        file: {
          id: savedFile.id,
          originalName: savedFile.originalName,
          mimeType: savedFile.mimeType,
          size: savedFile.size.toString(),
          createdAt: savedFile.createdAt,
        },
      });
    } catch (error) {
      if (storageKey) {
        try {
          await deleteFile(storageKey);
        } catch (cleanupError) {
          console.error("File cleanup error:", cleanupError);
        }
      }

      console.error("File upload error:", error);

      return res.status(500).json({
        success: false,
        message: "File upload failed. Please try again.",
      });
    }
  }
);

// S15: Download a file belonging to the authenticated user.
router.get("/download/:id", authenticate, async (req, res) => {
  try {
    const fileId = req.params.id;

    if (typeof fileId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid file ID.",
      });
    }

    const file = await prisma.file.findFirst({
      where: {
        id: fileId,
        userId: req.user!.id,
      },
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found.",
      });
    }

    const downloadName = file.originalName.replace(/["\r\n]/g, "_");

    res.setHeader("Content-Type", file.mimeType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${downloadName}"`
    );
    res.setHeader("Content-Length", file.size.toString());

    const fileStream = getFileStream(file.storageKey);

    fileStream.on("error", (error) => {
      console.error("File download stream error:", error);

      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: "Could not download the file.",
        });
      } else {
        res.destroy(error);
      }
    });

    fileStream.pipe(res);
  } catch (error) {
    console.error("File download error:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "File download failed. Please try again.",
      });
    }
  }
});

export default router;
