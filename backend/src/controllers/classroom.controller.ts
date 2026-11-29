import { Request, Response } from "express";
import { oauth2Client, classroomScopes } from "../config/google-oauth";
import {
  generateOAuthState,
  hashOAuthState,
  validateOAuthState,
} from "../utils/oauth-state";

import { google } from "googleapis";
import prisma from "../config/database";
import { encryptToken, decryptToken } from "../utils/token-encryption";
import { importClassroomAssignments } from "../services/classroom-import.service";


export async function connectClassroom(req: Request, res: Response) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const state = generateOAuthState();

    await prisma.classroomOAuthState.create({
      data: {
        userId,
        stateHash: hashOAuthState(state),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const authorizationUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: classroomScopes,
      state,
    });

    return res.redirect(authorizationUrl);
  } catch (error) {
    console.error("Classroom connection error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not start Google Classroom authorization.",
    });
  }
}

export async function classroomCallback(req: Request, res: Response) {
  const frontendUrl = process.env.FRONTEND_URL;

  if (!frontendUrl) {
    return res.status(500).send("Frontend URL is not configured.");
  }

  const redirect = (status: string) =>
    res.redirect(`${frontendUrl}/?classroom=${status}`);

 const state = req.query.state;

if (typeof state !== "string") {
  return redirect("failed");
}

const stateRecord = await prisma.classroomOAuthState.findFirst({
  where: {
    stateHash: hashOAuthState(state),
    usedAt: null,
    expiresAt: { gt: new Date() },
  },
});

if (!stateRecord) {
  return redirect("failed");
}

const consumedState = await prisma.classroomOAuthState.updateMany({
  where: {
    id: stateRecord.id,
    usedAt: null,
    expiresAt: { gt: new Date() },
  },
  data: {
    usedAt: new Date(),
  },
});

if (consumedState.count !== 1) {
  return redirect("failed");
}

const userId = stateRecord.userId;

  const code = req.query.code;

  if (typeof code !== "string") {
    return res.status(400).send("Invalid OAuth callback.");
  }

  try {
    const callbackClient = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

const { tokens } = await callbackClient.getToken(code);

    if (!tokens.access_token) {
      return redirect("failed");
    }

    // Use a separate OAuth client for this request.
    const identityClient = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    identityClient.setCredentials(tokens);

    const oauth2 = google.oauth2({
      version: "v2",
      auth: identityClient,
    });

    const { data: profile } = await oauth2.userinfo.get();

    if (!profile.id || !profile.email || !profile.verified_email) {
      return redirect("failed");
    }

    const existing = await prisma.classroomIntegration.findUnique({
      where: { userId},
    });

    // Preserve the existing refresh token only when reconnecting
    // the same Google account.
    const refreshToken = tokens.refresh_token
      ? encryptToken(tokens.refresh_token)
      : existing?.googleAccountId === profile.id
        ? existing.refreshTokenEncrypted
        : null;

    // Daily synchronization requires a refresh token.
    if (!refreshToken) {
      return redirect("failed");
    }

    await prisma.classroomIntegration.upsert({
      where: { userId },
      update: {
        googleAccountId: profile.id,
        googleEmail: profile.email,
        accessTokenEncrypted: encryptToken(tokens.access_token),
        refreshTokenEncrypted: refreshToken,
        tokenExpiresAt: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : null,
        status: "CONNECTED",
        connectedAt: new Date(),
      },
      create: {
        userId,
        googleAccountId: profile.id,
        googleEmail: profile.email,
        accessTokenEncrypted: encryptToken(tokens.access_token),
        refreshTokenEncrypted: refreshToken,
        tokenExpiresAt: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : null,
        status: "CONNECTED",
      },
    });

    return redirect("connected");
  } catch (error) {
    console.error("Classroom OAuth callback failed:", error);
    return redirect("failed");
  }
}

export async function getClassroomStatus(req: Request, res: Response) {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const integration = await prisma.classroomIntegration.findUnique({
      where: { userId: req.user.id },
      select: {
        googleEmail: true,
        status: true,
        connectedAt: true,
        lastSuccessfulSyncAt: true,
      },
    });

    if (!integration) {
      return res.json({
        success: true,
        connected: false,
      });
    }

    return res.json({
      success: true,
      connected: integration.status === "CONNECTED",
      account: integration.googleEmail,
      status: integration.status,
      connectedAt: integration.connectedAt,
      lastSuccessfulSyncAt: integration.lastSuccessfulSyncAt,
    });
  } catch (error) {
    console.error("Classroom status check failed:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve Classroom connection status.",
    });
  }
}

export async function disconnectClassroom(req: Request, res: Response) {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const integration = await prisma.classroomIntegration.findUnique({
      where: { userId: req.user.id },
    });

    if (!integration) {
      return res.status(404).json({
        success: false,
        message: "No Classroom account is connected.",
      });
    }

    // Attempt to revoke the Google access token.
    try {
      const client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URI
      );

      client.setCredentials({
        access_token: decryptToken(integration.accessTokenEncrypted),
      });

      await client.revokeCredentials();
    } catch (revokeError) {
      console.error("Google token revocation failed:", revokeError);
      // Continue disconnecting locally even if Google is unavailable.
    }

    await prisma.classroomIntegration.delete({
      where: { userId: req.user.id },
    });

    return res.json({
      success: true,
      message: "Google Classroom disconnected successfully.",
    });
  } catch (error) {
    console.error("Classroom disconnect failed:", error);

    return res.status(500).json({
      success: false,
      message: "Could not disconnect Google Classroom.",
    });
  }
}

export async function importAssignments(req: Request, res: Response) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const result = await importClassroomAssignments(userId);

    return res.status(200).json(result);
  } catch (error) {
    console.error("Assignment import error:", error);

    return res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to import assignments.",
    });
  }
}