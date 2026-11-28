
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app";
import prisma from "../src/config/database";
import { createTestUserSession } from "./test-auth";

const USER_S06_A = "55555555-5555-4555-8555-555555555551";
const USER_S06_B = "55555555-5555-4555-8555-555555555552";
const COURSE_A_1 = "dddddddd-dddd-4ddd-8ddd-ddddddddddd1";
const COURSE_A_2 = "dddddddd-dddd-4ddd-8ddd-ddddddddddd2";
const COURSE_B_1 = "dddddddd-dddd-4ddd-8ddd-ddddddddddd3";
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

let server: http.Server;
let baseUrl = "";
let userACookie: string;
let userBCookie: string;

before(async () => {
  await prisma.reminder.deleteMany({
    where: { user_id: { in: [USER_S06_A, USER_S06_B] } },
  });

  await prisma.deadline.deleteMany({
    where: { user_id: { in: [USER_S06_A, USER_S06_B] } },
  });

  await prisma.course.deleteMany({
    where: { user_id: { in: [USER_S06_A, USER_S06_B] } },
  });

  await prisma.user.upsert({
    where: { id: USER_S06_A },
    update: {},
    create: {
      id: USER_S06_A,
      email: "tayyab.s06.a@example.com",
    },
  });

  await prisma.user.upsert({
    where: { id: USER_S06_B },
    update: {},
    create: {
      id: USER_S06_B,
      email: "tayyab.s06.b@example.com",
    },
  });

  userACookie = await createTestUserSession(
    USER_S06_A,
    "tayyab.s06.a@example.com"
  );

  userBCookie = await createTestUserSession(
    USER_S06_B,
    "tayyab.s06.b@example.com"
  );

  await prisma.course.upsert({
    where: { id: COURSE_A_1 },
    update: {},
    create: {
      id: COURSE_A_1,
      user_id: USER_S06_A,
      name: "Software Engineering",
      classroom_id: "gc-s06-a1",
    },
  });

  await prisma.course.upsert({
    where: { id: COURSE_A_2 },
    update: {},
    create: {
      id: COURSE_A_2,
      user_id: USER_S06_A,
      name: "Operating Systems",
      classroom_id: "gc-s06-a2",
    },
  });

  await prisma.course.upsert({
    where: { id: COURSE_B_1 },
    update: {},
    create: {
      id: COURSE_B_1,
      user_id: USER_S06_B,
      name: "Secret Course B",
      classroom_id: "gc-s06-b1",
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
    where: { user_id: { in: [USER_S06_A, USER_S06_B] } },
  });

  await prisma.deadline.deleteMany({
    where: { user_id: { in: [USER_S06_A, USER_S06_B] } },
  });

  await prisma.course.deleteMany({
    where: { user_id: { in: [USER_S06_A, USER_S06_B] } },
  });

  await new Promise<void>((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve()))
  );

  await prisma.$disconnect();
});

async function createTestDeadline(
  cookie: string,
  courseId: string,
  dueAt: Date
) {
  const iso = dueAt.toISOString();

  const res = await fetch(`${baseUrl}/api/deadlines`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
    },
    body: JSON.stringify({
      title: "Initial S06 Deadline",
      course_id: courseId,
      dueDate: iso.slice(0, 10),
      dueTime: iso.slice(11, 16),
      dueAt: iso,
    }),
  });

  const body = (await res.json()) as { data: { id: string } };

  assert.equal(res.status, 201, "Test deadline should be created successfully");

  return body.data.id;
}

test("S06: Edit deadline API validation, ownership security & reminder rescheduling", async (t) => {
  await t.test(
    "Functional: Valid edit updates title, course, due_at, persists in GET /api/deadlines & reschedules reminder",
    async () => {
      const initialDue = new Date(Date.now() + 3 * TWENTY_FOUR_HOURS_MS);

      const deadlineId = await createTestDeadline(
        userACookie,
        COURSE_A_1,
        initialDue
      );

      const newDue = new Date(Date.now() + 5 * TWENTY_FOUR_HOURS_MS);
      const newIso = newDue.toISOString();

      const patchRes = await fetch(`${baseUrl}/api/deadlines/${deadlineId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: userACookie,
        },
        body: JSON.stringify({
          title: "Updated Architecture Specification",
          course_id: COURSE_A_2,
          dueDate: newIso.slice(0, 10),
          dueTime: newIso.slice(11, 16),
          dueAt: newIso,
          user_id: USER_S06_B,
        }),
      });

      assert.equal(patchRes.status, 200);

      const patchBody = (await patchRes.json()) as {
        success: boolean;
        data: {
          id: string;
          title: string;
          courseId: string;
          courseName: string;
          dueAt: string;
        };
      };

      assert.equal(patchBody.success, true);
      assert.equal(
        patchBody.data.title,
        "Updated Architecture Specification"
      );
      assert.equal(patchBody.data.courseId, COURSE_A_2);
      assert.equal(patchBody.data.courseName, "Operating Systems");
      assert.equal(
        new Date(patchBody.data.dueAt).getTime(),
        newDue.getTime()
      );

      const reminder = await prisma.reminder.findUnique({
        where: { deadline_id: deadlineId },
      });

      assert.ok(reminder);
      assert.equal(reminder.status, "PENDING");
      assert.equal(
        reminder.scheduled_at.getTime(),
        newDue.getTime() - TWENTY_FOUR_HOURS_MS
      );

      const getRes = await fetch(`${baseUrl}/api/deadlines`, {
        headers: { Cookie: userACookie },
      });

      const getBody = (await getRes.json()) as {
        data: Array<{
          id: string;
          title: string;
          courseName: string;
        }>;
      };

      const found = getBody.data.find((d) => d.id === deadlineId);

      assert.ok(found);
      assert.equal(found.title, "Updated Architecture Specification");
      assert.equal(found.courseName, "Operating Systems");
    }
  );

  await t.test(
    "BVA: Title length 255 is accepted (200); 256 is rejected (400)",
    async () => {
      const due = new Date(Date.now() + 4 * TWENTY_FOUR_HOURS_MS);

      const deadlineId = await createTestDeadline(
        userACookie,
        COURSE_A_1,
        due
      );

      const iso = due.toISOString();

      const okRes = await fetch(`${baseUrl}/api/deadlines/${deadlineId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: userACookie,
        },
        body: JSON.stringify({
          title: "A".repeat(255),
          course_id: COURSE_A_1,
          dueDate: iso.slice(0, 10),
          dueTime: iso.slice(11, 16),
          dueAt: iso,
        }),
      });

      assert.equal(okRes.status, 200);

      const failRes = await fetch(`${baseUrl}/api/deadlines/${deadlineId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: userACookie,
        },
        body: JSON.stringify({
          title: "B".repeat(256),
          course_id: COURSE_A_1,
          dueDate: iso.slice(0, 10),
          dueTime: iso.slice(11, 16),
          dueAt: iso,
        }),
      });

      assert.equal(failRes.status, 400);
    }
  );

  await t.test(
    "Integration (S17): Moving due date within 24h cancels existing PENDING reminder",
    async () => {
      const initialDue = new Date(Date.now() + 3 * TWENTY_FOUR_HOURS_MS);

      const deadlineId = await createTestDeadline(
        userACookie,
        COURSE_A_1,
        initialDue
      );

      const within24h = new Date(Date.now() + 10 * 60 * 60 * 1000);
      const iso = within24h.toISOString();

      const patchRes = await fetch(`${baseUrl}/api/deadlines/${deadlineId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: userACookie,
        },
        body: JSON.stringify({
          title: "Moved within 24h",
          course_id: COURSE_A_1,
          dueDate: iso.slice(0, 10),
          dueTime: iso.slice(11, 16),
          dueAt: iso,
        }),
      });

      assert.equal(patchRes.status, 200);

      const reminder = await prisma.reminder.findUnique({
        where: { deadline_id: deadlineId },
      });

      assert.ok(reminder);
      assert.equal(reminder.status, "CANCELLED");
    }
  );

  await t.test(
    "Negative & Security: Unauthenticated (401), invalid input (400), cross-user deadline/course (404)",
    async () => {
      const due = new Date(Date.now() + 3 * TWENTY_FOUR_HOURS_MS);
      const iso = due.toISOString();

      const userADeadlineId = await createTestDeadline(
        userACookie,
        COURSE_A_1,
        due
      );

      const unauthRes = await fetch(
        `${baseUrl}/api/deadlines/${userADeadlineId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "No Auth",
            course_id: COURSE_A_1,
            dueDate: iso.slice(0, 10),
            dueTime: iso.slice(11, 16),
          }),
        }
      );

      assert.equal(unauthRes.status, 401);

      const badIdRes = await fetch(`${baseUrl}/api/deadlines/not-a-uuid`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: userACookie,
        },
        body: JSON.stringify({
          title: "Bad ID",
          course_id: COURSE_A_1,
          dueDate: iso.slice(0, 10),
          dueTime: iso.slice(11, 16),
        }),
      });

      assert.equal(badIdRes.status, 400);

      const blankTitleRes = await fetch(
        `${baseUrl}/api/deadlines/${userADeadlineId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: userACookie,
          },
          body: JSON.stringify({
            title: "    ",
            course_id: COURSE_A_1,
            dueDate: iso.slice(0, 10),
            dueTime: iso.slice(11, 16),
          }),
        }
      );

      assert.equal(blankTitleRes.status, 400);

      const badDateRes = await fetch(
        `${baseUrl}/api/deadlines/${userADeadlineId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: userACookie,
          },
          body: JSON.stringify({
            title: "Valid Title",
            course_id: COURSE_A_1,
            dueDate: "2026-02-30",
            dueTime: "12:00",
          }),
        }
      );

      assert.equal(badDateRes.status, 400);

      const crossUserDeadlineRes = await fetch(
        `${baseUrl}/api/deadlines/${userADeadlineId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: userBCookie,
          },
          body: JSON.stringify({
            title: "Hijacked Title",
            course_id: COURSE_B_1,
            dueDate: iso.slice(0, 10),
            dueTime: iso.slice(11, 16),
          }),
        }
      );

      assert.equal(crossUserDeadlineRes.status, 404);

      const crossUserCourseRes = await fetch(
        `${baseUrl}/api/deadlines/${userADeadlineId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: userACookie,
          },
          body: JSON.stringify({
            title: "Cross Course",
            course_id: COURSE_B_1,
            dueDate: iso.slice(0, 10),
            dueTime: iso.slice(11, 16),
          }),
        }
      );

      assert.equal(crossUserCourseRes.status, 404);
    }
  );
});
