import prisma from "../../src/config/database";
import { createSession } from "../../src/services/session.service";

export async function createTestAuthCookie(
  userId: string,
  email?: string
): Promise<string> {
  await prisma.user.upsert({
    where: { id: userId },
    update: {
      emailVerified: true,
      accountStatus: "ACTIVE",
    },
    create: {
      id: userId,
      email: email ?? `test-${userId}@example.com`,
      emailVerified: true,
      accountStatus: "ACTIVE",
    },
  });

  const { token } = await createSession(
    userId,
    "Automated Test",
    "TEST"
  );

  return `session=${token}`;
}