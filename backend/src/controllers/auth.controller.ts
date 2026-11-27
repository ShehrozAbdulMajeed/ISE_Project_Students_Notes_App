
import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { registerUser } from "../services/auth.service";
import { sendVerificationEmail } from "../services/email.service";
import prisma from "../config/database";
import { hashVerificationToken } from "../utils/verificationToken";
import { loginUser } from "../services/auth.service";

export async function register(req: Request, res: Response) {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required.",
    });
  }

  try {
    const result = await registerUser(email, password);

    await sendVerificationEmail(
      result.user.email,
      result.verificationToken
    );

    return res.status(201).json({
      success: true,
      message: "Registration successful. Check your email to verify your account.",
      data: result.user,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PASSWORD_TOO_SHORT") {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters.",
        });
      }

      if (error.message === "EMAIL_ALREADY_REGISTERED") {
        return res.status(409).json({
          success: false,
          message: "An account with this email already exists.",
        });
      }
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  }
}


export async function verifyEmail(req: Request, res: Response) {
  const token = req.query.token;

  if (typeof token !== "string" || !token) {
    return res.status(400).json({
      success: false,
      message: "Invalid verification link.",
    });
  }

  try {
    const tokenHash = hashVerificationToken(token);

    const verificationRecord =
      await prisma.emailVerificationToken.findUnique({
        where: { tokenHash },
      });

    if (!verificationRecord) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link.",
      });
    }

    const verified = await prisma.$transaction(async (tx) => {
      const result = await tx.emailVerificationToken.updateMany({
        where: {
          id: verificationRecord.id,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (result.count !== 1) {
        return false;
      }

      await tx.user.update({
        where: { id: verificationRecord.userId },
        data: { emailVerified: true },
      });

      return true;
    });

    if (!verified) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Email verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Email verification failed. Please try again.",
    });
  }
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required.",
    });
  }

  try {
    const result = await loginUser(email, password);

    res.cookie("session", result.session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 2 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: result.user,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INVALID_CREDENTIALS") {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }

      if (error.message === "EMAIL_NOT_VERIFIED") {
        return res.status(403).json({
          success: false,
          message: "Please verify your email before logging in.",
        });
      }

      if (error.message === "ACCOUNT_NOT_ACTIVE") {
        return res.status(403).json({
          success: false,
          message: "This account is not currently active.",
        });
      }
    }

    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
}

export async function getCurrentUser(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Authenticated successfully.",
    data: {
      id: req.user.id,
      email: req.user.email,
    },
  });
}

export async function logout(req: Request, res: Response) {
  try {
    if (req.user?.sessionId) {
      await prisma.userSession.updateMany({
        where: {
          id: req.user.sessionId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
          revocationReason: "USER_LOGOUT",
        },
      });
    }

    res.clearCookie("session", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      success: false,
      message: "Logout failed. Please try again.",
    });
  }
}