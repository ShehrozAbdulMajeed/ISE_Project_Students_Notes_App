import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import dotenv from "dotenv";
import app from "../src/app";
import prisma from "../src/config/database";
import { createTestAuthCookie } from "./helpers/test-auth";

dotenv.config();

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const USER_EMPTY = "33333333-3333-4333-8333-333333333333";

let server: http.Server;
let baseUrl: string;

describe("S04: View Deadlines API", () => {
  before(async () => {

// Create test users
    await prisma.user.upsert({
      where: { id: USER_A },
      update: { emailVerified: true },
      create: {
        id: USER_A,
        email: "s04-user-a@example.com",
        emailVerified: true,
      },
    });

    await prisma.user.upsert({
      where: { id: USER_B },
      update: { emailVerified: true },
      create: {
        id: USER_B,
        email: "s04-user-b@example.com",
        emailVerified: true,
      },
    });

    await prisma.user.upsert({
      where: { id: USER_EMPTY },
      update: { emailVerified: true },
      create: {
        id: USER_EMPTY,
        email: "s04-user-empty@example.com",
        emailVerified: true,
      },
    });


    // Create courses
    const course = await prisma.course.upsert({
      where: { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2" },
      update: {},
      create: {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2",
        user_id: USER_A,
        name: "Software Engineering",
      },
    });

    // Clear previous test deadlines to keep repeated test runs predictable
    await prisma.deadline.deleteMany({
      where: {
        user_id: { in: [USER_A, USER_B] },
      },
    });

    // Seed User A's five deadlines
    await prisma.deadline.createMany({
      data: [
        {
          user_id: USER_A,
          course_id: course.id,
          title: "Assignment One",
          due_at: new Date("2026-12-01T10:00:00Z"),
          source: "MANUAL",
        },
        {
          user_id: USER_A,
          course_id: course.id,
          title: "Assignment Two",
          due_at: new Date("2026-12-02T10:00:00Z"),
          source: "MANUAL",
        },
        {
          user_id: USER_A,
          course_id: course.id,
          title: "Assignment Three",
          due_at: new Date("2026-12-03T10:00:00Z"),
          source: "CLASSROOM",
        },
        {
          user_id: USER_A,
          course_id: null,
          title: "Submit Scholarship Verification Form",
          due_at: new Date("2026-12-04T10:00:00Z"),
          source: "MANUAL",
        },
        {
          user_id: USER_A,
          course_id: course.id,
          title: "Optional Reading: Clean Architecture",
          due_at: null,
          source: "MANUAL",
        },
        {
          user_id: USER_B,
          title: "SECRET USER B THESIS DRAFT",
          due_at: new Date("2026-12-01T09:00:00Z"),
          source: "MANUAL",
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
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  it("returns 401 when unauthenticated", async () => {
    const res = await fetch(`${baseUrl}/api/deadlines`);
    assert.equal(res.status, 401);
  });

  it("returns chronological deadlines (NULLS LAST) scoped only to User A", async () => {
   const cookie = await createTestAuthCookie(USER_A);

const res = await fetch(`${baseUrl}/api/deadlines`, {
  headers: { Cookie: cookie },
});
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.length, 5);

    const titles: string[] = body.data.map((d: { title: string }) => d.title);
    assert.equal(titles.includes("SECRET USER B THESIS DRAFT"), false);

    // Null due date must appear last
    assert.equal(body.data[4].dueAt, null);
    assert.equal(body.data[4].title, "Optional Reading: Clean Architecture");

    // Non-null due dates must be ascending
    const dated = body.data.slice(0, 4).map((d: { dueAt: string }) => new Date(d.dueAt).getTime());
    for (let i = 1; i < dated.length; i++) {
      assert.ok(dated[i - 1] <= dated[i]);
    }

    // Null course_id maps to "Unassigned"
    const unassigned = body.data.find(
      (d: { title: string }) => d.title === "Submit Scholarship Verification Form"
    );
    assert.equal(unassigned?.courseName, "Unassigned");
  });

  it("returns empty array for an authenticated user with no deadlines", async () => {
   const cookie = await createTestAuthCookie(USER_EMPTY);

const res = await fetch(`${baseUrl}/api/deadlines`, {
  headers: { Cookie: cookie },
});
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.success, true);
    assert.deepEqual(body.data, []);
  });
});