import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app";
import prisma from "../src/config/database";
import { createTestAuthCookie } from "./helpers/test-auth";

const USER_S08_A = "77777777-7777-4777-8777-777777777771";
const USER_S08_B = "77777777-7777-4777-8777-777777777772";
const COURSE_S08_A = "ffffffff-ffff-4fff-8fff-fffffffffff1";
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

let server: http.Server;
let baseUrl = "";

before(async () => {
  await prisma.reminder.deleteMany({
    where: { user_id: { in: [USER_S08_A, USER_S08_B] } },
  });
  await prisma.deadline.deleteMany({
    where: { user_id: { in: [USER_S08_A, USER_S08_B] } },
  });
  await prisma.course.deleteMany({
    where: { user_id: { in: [USER_S08_A, USER_S08_B] } },
  });

  await prisma.user.upsert({
    where: { id: USER_S08_A },
    update: {},
    create: { id: USER_S08_A, email: "tayyab.s08.a@example.com" },
  });

  await prisma.user.upsert({
    where: { id: USER_S08_B },
    update: {},
    create: { id: USER_S08_B, email: "tayyab.s08.b@example.com" },
  });

  await prisma.course.upsert({
    where: { id: COURSE_S08_A },
    update: {},
    create: {
      id: COURSE_S08_A,
      user_id: USER_S08_A,
      name: "Computer Networks",
      classroom_id: "gc-s08-a1",
    },
  });

  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (address && typeof address === "object") {
    baseUrl = `http://127.0.0.1:${address.port}`;
  }
});

after(async () => {
  await prisma.reminder.deleteMany({
    where: { user_id: { in: [USER_S08_A, USER_S08_B] } },
  });
  await prisma.deadline.deleteMany({
    where: { user_id: { in: [USER_S08_A, USER_S08_B] } },
  });
  await prisma.course.deleteMany({
    where: { user_id: { in: [USER_S08_A, USER_S08_B] } },
  });
  await new Promise<void>((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve()))
  );
  await prisma.$disconnect();
});

async function createFutureDeadline(userId: string) {
  const dueAt = new Date(Date.now() + 3 * TWENTY_FOUR_HOURS_MS);
  const iso = dueAt.toISOString();
  const res = await fetch(`${baseUrl}/api/deadlines`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: await createTestAuthCookie(userId),
    },
    body: JSON.stringify({
      title: "S08 Delete Target",
      course_id: COURSE_S08_A,
      dueDate: iso.slice(0, 10),
      dueTime: iso.slice(11, 16),
      dueAt: iso,
    }),
  });
  const body = (await res.json()) as { data: { id: string } };
  return body.data.id;
}

test("S08: Delete deadline API ownership security & reminder cleanup", async (t) => {
  await t.test(
    "Functional & Integration (S17): Deleting owned deadline removes deadline + reminder and disappears from GET /api/deadlines",
    async () => {
      const deadlineId = await createFutureDeadline(USER_S08_A);

      const reminderBefore = await prisma.reminder.findUnique({
        where: { deadline_id: deadlineId },
      });
      assert.ok(reminderBefore);

      const delRes = await fetch(`${baseUrl}/api/deadlines/${deadlineId}`, {
        method: "DELETE",
        headers: {
          Cookie: await createTestAuthCookie(USER_S08_A),
        },
      });

      assert.equal(delRes.status, 200);
      const delBody = (await delRes.json()) as {
        success: boolean;
        data: { id: string };
      };
      assert.equal(delBody.success, true);
      assert.equal(delBody.data.id, deadlineId);

      const deadlineAfter = await prisma.deadline.findUnique({
        where: { id: deadlineId },
      });
      assert.equal(deadlineAfter, null);

      const reminderAfter = await prisma.reminder.findUnique({
        where: { deadline_id: deadlineId },
      });
      assert.equal(reminderAfter, null);

      const getRes = await fetch(`${baseUrl}/api/deadlines`, {
        headers: { Cookie: await createTestAuthCookie(USER_S08_A), },
      });
      const getBody = (await getRes.json()) as {
        data: Array<{ id: string }>;
      };
      assert.equal(
        getBody.data.some((d) => d.id === deadlineId),
        false
      );
    }
  );

  await t.test(
    "Negative & Security: Unauthenticated (401), invalid UUID (400), non-existent/cross-user delete (404) preserves User A deadline",
    async () => {
      const deadlineId = await createFutureDeadline(USER_S08_A);

      const unauthRes = await fetch(`${baseUrl}/api/deadlines/${deadlineId}`, {
        method: "DELETE",
      });
      assert.equal(unauthRes.status, 401);

      const badUuidRes = await fetch(`${baseUrl}/api/deadlines/not-a-uuid`, {
        method: "DELETE",
        headers: { Cookie: await createTestAuthCookie(USER_S08_A), },
      });
      assert.equal(badUuidRes.status, 400);

      const crossUserRes = await fetch(`${baseUrl}/api/deadlines/${deadlineId}`, {
        method: "DELETE",
        headers: { Cookie: await createTestAuthCookie(USER_S08_B), },
      });
      assert.equal(crossUserRes.status, 404);

      const stillExists = await prisma.deadline.findUnique({
        where: { id: deadlineId },
      });
      assert.ok(stillExists);

      const secondDeleteRes = await fetch(
        `${baseUrl}/api/deadlines/00000000-0000-4000-8000-000000000099`,
        {
          method: "DELETE",
          headers: {Cookie: await createTestAuthCookie(USER_S08_A), },
        }
      );
      assert.equal(secondDeleteRes.status, 404);
    }
  );
});