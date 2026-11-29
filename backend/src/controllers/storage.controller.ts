import { Request, Response } from "express";
import { getStorageOverview } from "../services/storage-quota.service";

export async function getStorageOverviewController(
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

    const overview = await getStorageOverview(req.user.id);

    return res.status(200).json({
      success: true,
      data: overview,
    });
  } catch (error) {
    console.error("Storage overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve storage information.",
    });
  }
}