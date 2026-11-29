import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app";
import prisma from "../src/config/database";
import { createTestAuthCookie } from "./helpers/test-auth";

const USER_S07_A = "66666666-6666-4666-8666-666666666661";
const USER_S07_B = "66666666-6666-4666-8666-666666666662";
const COURSE_S07_A = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1";
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

let server: http.Server;
let baseUrl = "";

before(async () => {
  await prisma.reminder.deleteMany({
    where: { user_id: { in: [USER_S07_A, USER_S07_B] } },
  });
  await prisma.deadline.deleteMany({
    where: { user_id: { in: [USER_S07_A, USER_S07_B] } },
  });
  await prisma.course.deleteMany({
    where: { user_id: { in: [USER_S07_A, USER_S07_B] } },
  });

  await prisma.user.upsert({
    where: { id: USER_S07_A },
    update: {},
    create: { id: USER_S07_A, email: "tayyab.s07.a@example.com" },
  });

  await prisma.user.upsert({
    where: { id: USER_S07_B },
    update: {},
    create: { id: USER_S07_B, email: "tayyab.s07.b@example.com" },
  });

  await prisma.course.upsert({
    where: { id: COURSE_S07_A },
    update: {},
    create: {
      id: COURSE_S07_A,
      user_id: USER_S07_A,
      name: "Database Systems",
      classroom_id: "gc-s07-a1",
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
    where: { user_id: { in: [USER_S07_A, USER_S07_B] } },
  });
  await prisma.deadline.deleteMany({
    where: { user_id: { in: [USER_S07_A, USER_S07_B] } },
  });
  await prisma.course.deleteMany({
    where: { user_id: { in: [USER_S07_A, USER_S07_B] } },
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
      title: "S07 Completion Target",
      course_id: COURSE_S07_A,
      dueDate: iso.slice(0, 10),
      dueTime: iso.slice(11, 16),
      dueAt: iso,
    }),
  });
  const body = (await res.json()) as { data: { id: string } };
  return body.data.id;
}

test("S07: Mark deadline complete & reminder cancellation", async (t) => {
  await t.test(
    "Functional & Integration (S17): Marking complete sets completed=true, completed_at, persists & cancels PENDING reminder",
    async () => {
      const deadlineId = await createFutureDeadline(USER_S07_A);

      const initialReminder = await prisma.reminder.findUnique({
        where: { deadline_id: deadlineId },
      });
      assert.ok(initialReminder);
      assert.equal(initialReminder.status, "PENDING");

      const completeRes = await fetch(
        `${baseUrl}/api/deadlines/${deadlineId}/complete`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: await createTestAuthCookie(USER_S07_A),
          },
          body: JSON.stringify({ completed: true }),
        }
      );

      assert.equal(completeRes.status, 200);
      const completeBody = (await completeRes.json()) as {
        success: boolean;
        data: { id: string; completed: boolean; completedAt: string | null };
      };
      assert.equal(completeBody.success, true);
      assert.equal(completeBody.data.completed, true);
      assert.ok(completeBody.data.completedAt);

      const cancelledReminder = await prisma.reminder.findUnique({
        where: { deadline_id: deadlineId },
      });
      assert.ok(cancelledReminder);
      assert.equal(cancelledReminder.status, "CANCELLED");

      const getRes = await fetch(`${baseUrl}/api/deadlines`, {
        headers: { Cookie: await createTestAuthCookie(USER_S07_A) },
      });
      const getBody = (await getRes.json()) as {
        data: Array<{ id: string; completed: boolean; completedAt: string | null }>;
      };
      const persisted = getBody.data.find((d) => d.id === deadlineId);
      assert.ok(persisted);
      assert.equal(persisted.completed, true);
      assert.ok(persisted.completedAt);
    }
  );

  await t.test(
    "Functional & Integration: Re-opening (completed=false) clears completed_at & restores PENDING reminder if >24h away",
    async () => {
      const deadlineId = await createFutureDeadline(USER_S07_A);

      await fetch(`${baseUrl}/api/deadlines/${deadlineId}/complete`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
         Cookie: await createTestAuthCookie(USER_S07_A),
        },
        body: JSON.stringify({ completed: true }),
      });

      const reopenRes = await fetch(
        `${baseUrl}/api/deadlines/${deadlineId}/complete`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
           Cookie: await createTestAuthCookie(USER_S07_A),
          },
          body: JSON.stringify({ completed: false }),
        }
      );

      assert.equal(reopenRes.status, 200);
      const reopenBody = (await reopenRes.json()) as {
        data: { completed: boolean; completedAt: string | null };
      };
      assert.equal(reopenBody.data.completed, false);
      assert.equal(reopenBody.data.completedAt, null);

      const restoredReminder = await prisma.reminder.findUnique({
        where: { deadline_id: deadlineId },
      });
      assert.ok(restoredReminder);
      assert.equal(restoredReminder.status, "PENDING");
    }
  );

  await t.test(
    "Negative & Security: Unauthenticated (401), invalid UUID/body (400), cross-user toggle (404)",
    async () => {
      const deadlineId = await createFutureDeadline(USER_S07_A);

      const unauthRes = await fetch(
        `${baseUrl}/api/deadlines/${deadlineId}/complete`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: true }),
        }
      );
      assert.equal(unauthRes.status, 401);

      const badUuidRes = await fetch(
        `${baseUrl}/api/deadlines/invalid-uuid/complete`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: await createTestAuthCookie(USER_S07_A),
          },
          body: JSON.stringify({ completed: true }),
        }
      );
      assert.equal(badUuidRes.status, 400);

      const badBodyRes = await fetch(
        `${baseUrl}/api/deadlines/${deadlineId}/complete`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
           Cookie: await createTestAuthCookie(USER_S07_A),
          },
          body: JSON.stringify({ completed: "yes" }),
        }
      );
      assert.equal(badBodyRes.status, 400);

      const crossUserRes = await fetch(
        `${baseUrl}/api/deadlines/${deadlineId}/complete`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: await createTestAuthCookie(USER_S07_B),
          },
          body: JSON.stringify({ completed: true }),
        }
      );
      assert.equal(crossUserRes.status, 404);
    }
  );
});