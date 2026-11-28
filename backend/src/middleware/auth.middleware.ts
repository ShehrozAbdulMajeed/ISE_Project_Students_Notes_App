
import { NextFunction, Request, Response } from "express";
import { findValidSession } from "../services/session.service";
import prisma from "../config/database";

export type AuthenticatedRequest = Request;

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        sessionId: string;
      };
    }
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const token = req.cookies?.session;

    if (!token || typeof token !== "string") {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const session = await findValidSession(token);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session is invalid or expired. Please log in again.",
      });
    }

    const now = new Date();
    const inactivityLimit = 2 * 60 * 60 * 1000;

    if (
      now.getTime() - session.lastActivityAt.getTime() >=
      inactivityLimit
    ) {
      await prisma.userSession.update({
        where: { id: session.id },
        data: {
          revokedAt: now,
          revocationReason: "INACTIVITY_TIMEOUT",
        },
      });

      res.clearCookie("session", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });

      return res.status(401).json({
        success: false,
        message: "Session expired due to inactivity. Please log in again.",
      });
    }

    await prisma.userSession.update({
      where: { id: session.id },
      data: {
        lastActivityAt: now,
        expiresAt: new Date(now.getTime() + inactivityLimit),
      },
    });

    res.cookie("session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: inactivityLimit,
    });

    req.user = {
      id: session.user.id,
      email: session.user.email,
      sessionId: session.id,
    };

    return next();
  } catch (error) {
    console.error("Authentication middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not authenticate request.",
    });
  }
}

// Both names use the same real session validation.
export const requireAuth = authenticate;
