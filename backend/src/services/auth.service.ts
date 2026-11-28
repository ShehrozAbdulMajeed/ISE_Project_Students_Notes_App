import { comparePassword } from "../utils/password";
import { createSession } from "./session.service";
import prisma from "../config/database";
import { hashPassword } from "../utils/password";
import {
  generateVerificationToken,
  hashVerificationToken,
} from "../utils/verificationToken";

const VERIFICATION_TOKEN_EXPIRY_HOURS = 24;

export async function registerUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  // Basic input validation
  if (!normalizedEmail || !password) {
    throw new Error("EMAIL_AND_PASSWORD_REQUIRED");
  }

  if (password.length < 8) {
    throw new Error("PASSWORD_TOO_SHORT");
  }

  // Check whether the email is already registered
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_REGISTERED");
  }

  // Generate secure password and verification token
  const passwordHash = await hashPassword(password);
  const verificationToken = generateVerificationToken();
  const tokenHash = hashVerificationToken(verificationToken);

  const expiresAt = new Date(
    Date.now() + VERIFICATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000
  );

  // Create all registration records atomically
  const user = await prisma.$transaction(async (transaction) => {
    return transaction.user.create({
      data: {
        email: normalizedEmail,
        emailVerified: false,
        authMethods: {
          create: {
            provider: "EMAIL_PASSWORD",
            passwordHash,
          },
        },
        verificationTokens: {
          create: {
            tokenHash,
            expiresAt,
          },
        },
      },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        createdAt: true,
      },
    });
  });

  // Return the raw token internally for the email-delivery layer.
  // Never return it in the public registration API response.
  return {
    user,
    verificationToken,
  };
}

export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: {
      authMethods: {
        where: { provider: "EMAIL_PASSWORD" },
      },
    },
  });

  if (!user || user.authMethods.length === 0) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const authMethod = user.authMethods[0];

  if (
    !authMethod.passwordHash ||
    !(await comparePassword(password, authMethod.passwordHash))
  ) {
    throw new Error("INVALID_CREDENTIALS");
  }

  if (!user.emailVerified) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  if (user.accountStatus !== "ACTIVE") {
    throw new Error("ACCOUNT_NOT_ACTIVE");
  }

  const session = await createSession(user.id);

  return {
    user: {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
    },
    session,
  };
}