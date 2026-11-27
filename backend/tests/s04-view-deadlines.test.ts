import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import dotenv from "dotenv";
import app from "../src/app";
import prisma from "../src/config/database";

dotenv.config();

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const USER_EMPTY = "33333333-3333-4333-8333-333333333333";

let server: http.Server;
let baseUrl: string;

describe("S04: View Deadlines API", () => {
  before(async () => {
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
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      headers: { "x-dev-user-id": USER_A },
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
    const res = await fetch(`${baseUrl}/api/deadlines`, {
      headers: { "x-dev-user-id": USER_EMPTY },
    });
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.success, true);
    assert.deepEqual(body.data, []);
  });
});