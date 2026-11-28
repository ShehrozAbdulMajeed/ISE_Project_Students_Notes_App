
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app";
import prisma from "../src/config/database";
import { createTestUserSession } from "./test-auth";

const USER_A_ID = "66666666-6666-4666-8666-666666666661";
const USER_B_ID = "66666666-6666-4666-8666-666666666662";
const USER_EMPTY_ID = "66666666-6666-4666-8666-666666666663";

const COURSE_A_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1";

const DEADLINE_IDS = [
  "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeea1",
  "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeea2",
  "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeea3",
  "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeea4",
  "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeea5",
  "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeea6",
];

let server: http.Server;
let baseUrl = "";
let userACookie: string;
let emptyUserCookie: string;

describe("S04: View Deadlines API", () => {
  before(async () => {
    userACookie = await createTestUserSession(
      USER_A_ID,
      "s04.user.a@example.com"
    );

    await createTestUserSession(
      USER_B_ID,
      "s04.user.b@example.com"
    );

    emptyUserCookie = await createTestUserSession(
      USER_EMPTY_ID,
      "s04.user.empty@example.com"
    );

    await prisma.course.upsert({
      where: { id: COURSE_A_ID },
      update: {},
      create: {
        id: COURSE_A_ID,
        user_id: USER_A_ID,
        name: "Introduction to Software Engineering",
        classroom_id: "gc-course-se-101",
      },
    });

    await prisma.deadline.deleteMany({
      where: { id: { in: DEADLINE_IDS } },
    });

    const now = Date.now();
    const hour = 60 * 60 * 1000;

    await prisma.deadline.createMany({
      data: [
        {
          id: DEADLINE_IDS[0],
          user_id: USER_A_ID,
          course_id: COURSE_A_ID,
          title: "Final Project Vertical Slice Submission",
          due_at: new Date(now + 72 * hour),
          source: "CLASSROOM",
          completed: false,
        },
        {
          id: DEADLINE_IDS[1],
          user_id: USER_A_ID,
          course_id: COURSE_A_ID,
          title: "Normalization Quiz Revision",
          due_at: new Date(now + 12 * hour),
          source: "MANUAL",
          completed: false,
        },
        {
          id: DEADLINE_IDS[2],
          user_id: USER_A_ID,
          course_id: COURSE_A_ID,
          title: "Architecture ADR Review",
          due_at: new Date(now - 24 * hour),
          source: "CLASSROOM",
          completed: true,
          completed_at: new Date(now - 26 * hour),
        },
        {
          id: DEADLINE_IDS[3],
          user_id: USER_A_ID,
          course_id: null,
          title: "Submit Scholarship Verification Form",
          due_at: new Date(now + 36 * hour),
          source: "MANUAL",
          completed: false,
        },
        {
          id: DEADLINE_IDS[4],
          user_id: USER_A_ID,
          course_id: COURSE_A_ID,
          title: "Optional Reading: Clean Architecture",
          due_at: null,
          source: "CLASSROOM",
          completed: false,
        },
        {
          id: DEADLINE_IDS[5],
          user_id: USER_B_ID,
          course_id: null,
          title: "SECRET USER B THESIS DRAFT",
          due_at: new Date(now + 6 * hour),
          source: "MANUAL",
          completed: false,
        },
      ],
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
    await prisma.deadline.deleteMany({
      where: { id: { in: DEADLINE_IDS } },
    });

    await prisma.course.deleteMany({
      where: { id: COURSE_A_ID },
    });

    await new Promise<void>((resolve) =>
      server.close(() => resolve())
    );

    await prisma.$disconnect();
  });

  it("returns 401 when unauthenticated", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`);
    assert.equal(res.status, 401);
  });

  it("returns chronological deadlines (NULLS LAST) scoped only to User A", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      headers: { Cookie: userACookie },
    });

    assert.equal(res.status, 200);

    const body = await res.json();

    assert.equal(body.success, true);
    assert.equal(body.data.length, 5);

    const titles: string[] = body.data.map(
      (d: { title: string }) => d.title
    );

    assert.equal(
      titles.includes("SECRET USER B THESIS DRAFT"),
      false
    );

    assert.equal(body.data[4].dueAt, null);

    assert.equal(
      body.data[4].title,
      "Optional Reading: Clean Architecture"
    );

    const dated = body.data
      .slice(0, 4)
      .map((d: { dueAt: string }) => new Date(d.dueAt).getTime());

    for (let i = 1; i < dated.length; i++) {
      assert.ok(dated[i - 1] <= dated[i]);
    }

    const unassigned = body.data.find(
      (d: { title: string }) =>
        d.title === "Submit Scholarship Verification Form"
    );

    assert.equal(unassigned?.courseName, "Unassigned");
  });

  it("returns empty array for an authenticated user with no deadlines", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      headers: { Cookie: emptyUserCookie },
    });

    assert.equal(res.status, 200);

    const body = await res.json();

    assert.equal(body.success, true);
    assert.deepEqual(body.data, []);
  });
});
