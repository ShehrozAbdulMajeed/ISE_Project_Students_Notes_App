
import { Request, Response } from "express";
import { getFiles } from "../services/file.service";

export async function getFilesController(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const folderId =
      typeof req.query.folderId === "string"
        ? req.query.folderId
        : undefined;

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : undefined;

    if (
      folderId !== undefined &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        folderId
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid folder ID.",
      });
    }

    const files = await getFiles(
      req.user.id,
      search ? undefined : folderId,
      search
    );

    return res.status(200).json({
      success: true,
      total: files.length,
      data: files,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "FOLDER_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Folder not found.",
      });
    }

    console.error("Get files error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve files.",
    });
  }
}
