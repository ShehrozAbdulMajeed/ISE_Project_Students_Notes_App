import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app";
import prisma from "../src/config/database";
import { createTestAuthCookie } from "./helpers/test-auth";

const USER_A_ID = "11111111-1111-4111-8111-111111111111";
const USER_B_ID = "22222222-2222-4222-8222-222222222222";
const COURSE_A_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const COURSE_B_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1";



let server: http.Server;
let baseUrl = "";
const createdDeadlineIds: string[] = [];
let cookieA: string;
let cookieB: string;



before(async () => {
  await prisma.user.upsert({
    where: { id: USER_A_ID },
    update: {},
    create: { id: USER_A_ID, email: "tayyab.s04@example.com" },
  });
  await prisma.user.upsert({
    where: { id: USER_B_ID },
    update: {},
    create: { id: USER_B_ID, email: "other.s04@example.com" },
  });

cookieA = await createTestAuthCookie(USER_A_ID);
cookieB = await createTestAuthCookie(USER_B_ID);

  await prisma.course.upsert({
    where: { id: COURSE_A_ID },
    update: {},
    create: {
      id: COURSE_A_ID,
      user_id: USER_A_ID,
      name: "Introduction to Software Engineering",
      classroom_id: "gc-cs301",
    },
  });

  await prisma.course.upsert({
    where: { id: COURSE_B_ID },
    update: {},
    create: {
      id: COURSE_B_ID,
      user_id: USER_B_ID,
      name: "User B Private Course",
      classroom_id: null,
    },
  });

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      if (addr && typeof addr === "object") {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  if (createdDeadlineIds.length > 0) {
    await prisma.deadline.deleteMany({
      where: { id: { in: createdDeadlineIds } },
    });
  }
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

test("S05: Create manual deadline & course API validation and security", async (t) => {
  await t.test("GET /api/courses returns only the logged-in user's courses", async () => {
    const res = await fetch(`${baseUrl}/api/courses`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.some((c: { id: string }) => c.id === COURSE_A_ID));
    assert.ok(!body.data.some((c: { id: string }) => c.id === COURSE_B_ID));
  });

  await t.test("Valid create saves MANUAL deadline with completed=false and appears in GET /api/deadlines", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
      },
      body: JSON.stringify({
        title: "  S05 Manual Integration Deadline  ",
        course_id: COURSE_A_ID,
        dueDate: "2026-12-05",
        dueTime: "14:30",
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.title, "S05 Manual Integration Deadline");
    assert.equal(body.data.source, "MANUAL");
    assert.equal(body.data.completed, false);
    assert.equal(body.data.courseId, COURSE_A_ID);
    createdDeadlineIds.push(body.data.id);

    // Verify it appears in GET /api/deadlines
    const listRes = await fetch(`${baseUrl}/api/deadlines`, {
      headers: { Cookie: cookieA },
    });
    const listBody = await listRes.json();
    const found = listBody.data.find((d: { id: string }) => d.id === body.data.id);
    assert.ok(found, "Newly created deadline must appear in GET /api/deadlines");
    assert.equal(found.source, "MANUAL");
    assert.equal(found.completed, false);
  });

  await t.test("Missing each required field returns 400", async () => {
    const payloads = [
      { course_id: COURSE_A_ID, dueDate: "2026-12-05", dueTime: "10:00" }, // missing title
      { title: "Valid Title", dueDate: "2026-12-05", dueTime: "10:00" }, // missing course_id
      { title: "Valid Title", course_id: COURSE_A_ID, dueTime: "10:00" }, // missing dueDate
      { title: "Valid Title", course_id: COURSE_A_ID, dueDate: "2026-12-05" }, // missing dueTime
    ];

    for (const payload of payloads) {
      const res = await fetch(`${baseUrl}/api/deadlines`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieA,
        },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 400);
    }
  });

  await t.test("Blank (whitespace-only) title returns 400", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
      },
      body: JSON.stringify({
        title: "     ",
        course_id: COURSE_A_ID,
        dueDate: "2026-12-05",
        dueTime: "10:00",
      }),
    });
    assert.equal(res.status, 400);
  });

  await t.test("Title exactly at max length (255) is accepted; 256 is rejected", async () => {
    const exactTitle = "A".repeat(255);
    const okRes = await fetch(`${baseUrl}/api/deadlines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
      },
      body: JSON.stringify({
        title: exactTitle,
        course_id: COURSE_A_ID,
        dueDate: "2026-12-06",
        dueTime: "09:00",
      }),
    });
    assert.equal(okRes.status, 201);
    const okBody = await okRes.json();
    createdDeadlineIds.push(okBody.data.id);

    const overTitle = "B".repeat(256);
    const failRes = await fetch(`${baseUrl}/api/deadlines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
      },
      body: JSON.stringify({
        title: overTitle,
        course_id: COURSE_A_ID,
        dueDate: "2026-12-06",
        dueTime: "09:00",
      }),
    });
    assert.equal(failRes.status, 400);
  });

  await t.test("Invalid date or time returns 400", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
      },
      body: JSON.stringify({
        title: "Bad Date Test",
        course_id: COURSE_A_ID,
        dueDate: "2026-02-30",
        dueTime: "10:00",
      }),
    });
    assert.equal(res.status, 400);
  });

  await t.test("Course belonging to another user is rejected (404)", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
       Cookie: cookieA,
      },
      body: JSON.stringify({
        title: "Cross-user Course Attack",
        course_id: COURSE_B_ID,
        dueDate: "2026-12-07",
        dueTime: "11:00",
      }),
    });
    assert.equal(res.status, 404);
  });

  await t.test("Client-sent user_id in request body is ignored; saved for authenticated user", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
       Cookie: cookieA,
      },
      body: JSON.stringify({
        user_id: USER_B_ID,
        title: "Spoofed Owner Test",
        course_id: COURSE_A_ID,
        dueDate: "2026-12-08",
        dueTime: "15:00",
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    createdDeadlineIds.push(body.data.id);

    // Must NOT appear in User B's deadlines
    const userBRes = await fetch(`${baseUrl}/api/deadlines`, {
      headers: { Cookie: cookieB },
    });
    const userBBody = await userBRes.json();
    assert.ok(
      !userBBody.data.some((d: { id: string }) => d.id === body.data.id),
      "Spoofed user_id must not leak deadline to User B"
    );

    // Must appear in User A's deadlines
    const userARes = await fetch(`${baseUrl}/api/deadlines`, {
      headers: { Cookie: cookieA },
    });
    const userABody = await userARes.json();
    assert.ok(
      userABody.data.some((d: { id: string }) => d.id === body.data.id),
      "Deadline must belong to authenticated User A"
    );
  });
});
