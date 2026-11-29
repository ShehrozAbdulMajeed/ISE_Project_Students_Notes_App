
import { Request, Response } from "express";
import webpush from "web-push";
import prisma from "../config/database";

function configureWebPush() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    throw new Error("VAPID environment variables are missing.");
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
}

export function getVapidPublicKeyController(
  _req: Request,
  res: Response
) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;

  if (!publicKey) {
    return res.status(500).json({
      success: false,
      message: "Push notifications are not configured.",
    });
  }

  return res.json({ publicKey });
}

export async function subscribePushController(
  req: Request,
  res: Response
) {
  try {
    const userId = req.user?.id;
    const { endpoint, keys } = req.body ?? {};

    if (
      !userId ||
      typeof endpoint !== "string" ||
      !endpoint.startsWith("https://") ||
      typeof keys?.p256dh !== "string" ||
      typeof keys?.auth !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid push subscription.",
      });
    }

    const existing = await prisma.pushSubscription.findUnique({
      where: { endpoint },
    });

    if (existing && existing.userId !== userId) {
      return res.status(409).json({
        success: false,
        message: "This browser subscription belongs to another account.",
      });
    }

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      update: {
        p256dh: keys.p256dh,
        auth: keys.auth,
      },
      create: {
        userId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Push subscription saved.",
    });
  } catch (error) {
    console.error("Push subscription error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save push subscription.",
    });
  }
}

export async function unsubscribePushController(
  req: Request,
  res: Response
) {
  try {
    const userId = req.user?.id;
    const { endpoint } = req.body ?? {};

    if (!userId || typeof endpoint !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid unsubscribe request.",
      });
    }

    await prisma.pushSubscription.deleteMany({
      where: { userId, endpoint },
    });

    return res.json({
      success: true,
      message: "Push subscription removed.",
    });
  } catch (error) {
    console.error("Push unsubscribe error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not remove push subscription.",
    });
  }
}
