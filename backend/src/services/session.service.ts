import prisma from "../config/database";
import {
  generateSessionToken,
  hashSessionToken,
} from "../utils/session";

const SESSION_DURATION_HOURS = 2;

export async function createSession(
  userId: string,
  deviceName?: string,
  deviceType?: string
) {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + SESSION_DURATION_HOURS * 60 * 60 * 1000
  );

  await prisma.userSession.create({
    data: {
      userId,
      sessionTokenHash: tokenHash,
      deviceName,
      deviceType,
      lastActivityAt: now,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

export async function findValidSession(token: string) {
  const tokenHash = hashSessionToken(token);

  const session = await prisma.userSession.findUnique({
    where: { sessionTokenHash: tokenHash },
    include: { user: true },
  });

  if (
    !session ||
    session.revokedAt ||
    session.expiresAt <= new Date() ||
    session.user.accountStatus !== "ACTIVE" ||
    !session.user.emailVerified
  ) {
    return null;
  }

  return session;
}