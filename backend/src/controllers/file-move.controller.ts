
import { Request, Response } from "express";
import prisma from "../config/database";

export async function moveFileController(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const fileId = req.params.id;
    if (typeof fileId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid file ID.",
      });
    }

    const { folderId } = req.body ?? {};

    if (folderId !== null && typeof folderId !== "string") {
      return res.status(400).json({
        success: false,
        message: "A valid destination folder ID is required, or null for root.",
      });
    }

    const file = await prisma.file.findFirst({
      where: {
        id: fileId,
        userId: req.user.id,
        deletedAt: null,
      },
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found.",
      });
    }

    if (folderId !== null) {
      const folder = await prisma.folder.findFirst({
        where: {
          id: folderId,
          userId: req.user.id,
        },
      });

      if (!folder) {
        return res.status(404).json({
          success: false,
          message: "Destination folder not found.",
        });
      }
    }

    const updatedFile = await prisma.file.update({
      where: { id: file.id },
      data: { folderId },
      select: {
        id: true,
        originalName: true,
        folderId: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "File moved successfully.",
      data: updatedFile,
    });
  } catch (error) {
    console.error("Move file error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not move file.",
    });
  }
}
