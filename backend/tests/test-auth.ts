import prisma from "../src/config/database";
import { createSession } from "../src/services/session.service";

export const USER_A_ID = "11111111-1111-4111-8111-111111111111";
export const USER_B_ID = "22222222-2222-4222-8222-222222222222";
export const USER_EMPTY_ID = "33333333-3333-4333-8333-333333333333";

export async function createTestUserSession(
  userId: string,
  email: string
): Promise<string> {
  await prisma.user.upsert({
    where: { id: userId },
    update: {
      emailVerified: true,
      accountStatus: "ACTIVE",
    },
    create: {
      id: userId,
      email,
      emailVerified: true,
      accountStatus: "ACTIVE",
    },
  });

  const session = await createSession(
    userId,
    "Automated Test",
    "TEST"
  );

  return `session=${session.token}`;
}