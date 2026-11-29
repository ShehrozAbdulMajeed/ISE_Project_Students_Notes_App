
import { Request, Response } from "express";
import {
  createFolder,
  getFolders,
} from "../services/folder.service";

export async function createFolderController(
  req: Request,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const { name, keyword, parentId } = req.body ?? {};

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Folder name is required.",
      });
    }

    if (
      keyword !== undefined &&
      keyword !== null &&
      typeof keyword !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Keyword must be a string.",
      });
    }

    if (
      parentId !== undefined &&
      parentId !== null &&
      typeof parentId !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Parent folder ID must be a string.",
      });
    }

    const folder = await createFolder(req.user.id, {
      name,
      keyword,
      parentId,
    });

    return res.status(201).json({
      success: true,
      message: "Folder created successfully.",
      data: folder,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "FOLDER_NAME_REQUIRED") {
        return res.status(400).json({
          success: false,
          message: "Folder name is required.",
        });
      }

      if (error.message === "PARENT_FOLDER_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Parent folder not found.",
        });
      }

      if (error.message === "KEYWORD_ALREADY_EXISTS") {
        return res.status(409).json({
          success: false,
          message: "This keyword is already used by another folder.",
        });
      }
    }

    console.error("Create folder error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create folder.",
    });
  }
}

export async function getFoldersController(
  req: Request,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const parentId =
      typeof req.query.parentId === "string"
        ? req.query.parentId
        : undefined;

    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : undefined;

    const folders = await getFolders(
      req.user.id,
      parentId,
      search
    );

    return res.status(200).json({
      success: true,
      total: folders.length,
      data: folders,
    });
  } catch (error) {
    console.error("Get folders error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve folders.",
    });
  }
}
