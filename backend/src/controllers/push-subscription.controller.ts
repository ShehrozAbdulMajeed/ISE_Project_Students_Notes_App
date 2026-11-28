import { Response } from "express";
import prisma from "../config/database";
import { AuthenticatedRequest } from "../middleware/auth.middleware";

export async function registerPushSubscription(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const userId = req.user?.id;
    const token =
      typeof req.body?.token === "string"
        ? req.body.token.trim()
        : "";

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!token || token.length > 4096) {
      return res.status(400).json({
        success: false,
        message: "A valid FCM token is required.",
      });
    }

    await prisma.pushSubscription.upsert({
      where: { token },
      create: {
        userId,
        token,
      },
      update: {
        userId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Push subscription registered successfully.",
    });
  } catch (error) {
    console.error("Push subscription registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not register push subscription.",
    });
  }
}

export async function deletePushSubscription(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const userId = req.user?.id;
    const token =
      typeof req.body?.token === "string"
        ? req.body.token.trim()
        : "";

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "An FCM token is required.",
      });
    }

    await prisma.pushSubscription.deleteMany({
      where: {
        userId,
        token,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Push subscription removed successfully.",
    });
  } catch (error) {
    console.error("Push subscription deletion error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not remove push subscription.",
    });
  }
}