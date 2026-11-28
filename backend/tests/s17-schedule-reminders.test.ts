
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app";
import prisma from "../src/config/database";
import { ReminderService } from "../src/services/reminder.service";
import { createTestUserSession } from "./test-auth";

const USER_S17_ID = "44444444-4444-4444-8444-444444444444";
const COURSE_S17_ID = "cccccccc-cccc-4ccc-8ccc-ccccccccccc1";
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

let server: http.Server;
let baseUrl = "";
let userS17Cookie: string;

before(async () => {
  await prisma.user.upsert({
    where: { id: USER_S17_ID },
    update: {},
    create: {
      id: USER_S17_ID,
      email: "tayyab.s17.isolated@example.com",
    },
  });

  userS17Cookie = await createTestUserSession(
    USER_S17_ID,
    "tayyab.s17.isolated@example.com"
  );

  await prisma.course.upsert({
    where: { id: COURSE_S17_ID },
    update: {},
    create: {
      id: COURSE_S17_ID,
      user_id: USER_S17_ID,
      name: "Software Engineering S17",
      classroom_id: "gc-s17",
    },
  });

  await prisma.reminder.deleteMany({
    where: { user_id: USER_S17_ID },
  });

  await prisma.deadline.deleteMany({
    where: { user_id: USER_S17_ID },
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
    where: { user_id: USER_S17_ID },
  });

  await prisma.deadline.deleteMany({
    where: { user_id: USER_S17_ID },
  });

  await new Promise<void>((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve()))
  );

  await prisma.$disconnect();
});

async function postDeadlineForDate(title: string, dueAt: Date) {
  const iso = dueAt.toISOString();
  const dueDate = iso.slice(0, 10);
  const dueTime = iso.slice(11, 16);

  const response = await fetch(`${baseUrl}/api/deadlines`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: userS17Cookie,
    },
    body: JSON.stringify({
      title,
      course_id: COURSE_S17_ID,
      dueDate,
      dueTime,
      dueAt: iso,
    }),
  });

  const body = (await response.json()) as {
    success?: boolean;
    data?: { id: string };
    message?: string;
  };

  return {
    status: response.status,
    deadlineId: body.data?.id,
  };
}

test("S17: Schedule reminders", async (t) => {
  await t.test(
    "Functional: Deadline due in 3 days creates 1 PENDING reminder exactly 24h before",
    async () => {
      const dueAt = new Date(Date.now() + 3 * TWENTY_FOUR_HOURS_MS);

      const { status, deadlineId } = await postDeadlineForDate(
        "[S17-TEST] Due in 3 days",
        dueAt
      );

      assert.equal(status, 201);
      assert.ok(deadlineId);

      const reminders = await prisma.reminder.findMany({
        where: { deadline_id: deadlineId },
      });

      assert.equal(reminders.length, 1);
      assert.equal(reminders[0].user_id, USER_S17_ID);
      assert.equal(reminders[0].status, "PENDING");
      assert.equal(
        reminders[0].scheduled_at.getTime(),
        dueAt.getTime() - TWENTY_FOUR_HOURS_MS
      );
    }
  );

  await t.test(
    "BVA: Due in 25h creates reminder; due in 23h creates no catch-up reminder",
    async () => {
      const dueIn25h = new Date(Date.now() + 25 * 60 * 60 * 1000);

      const res25 = await postDeadlineForDate(
        "[S17-TEST] Due in 25h",
        dueIn25h
      );

      assert.equal(res25.status, 201);
      assert.ok(res25.deadlineId);

      const reminder25 = await prisma.reminder.findUnique({
        where: { deadline_id: res25.deadlineId },
      });

      assert.ok(reminder25);
      assert.equal(reminder25.status, "PENDING");

      const dueIn23h = new Date(Date.now() + 23 * 60 * 60 * 1000);

      const res23 = await postDeadlineForDate(
        "[S17-TEST] Due in 23h",
        dueIn23h
      );

      assert.equal(res23.status, 201);
      assert.ok(res23.deadlineId);

      const reminder23 = await prisma.reminder.findUnique({
        where: { deadline_id: res23.deadlineId },
      });

      assert.equal(reminder23, null);
    }
  );

  await t.test(
    "BVA Exact 24h boundary: scheduled_at == now creates reminder; 1ms under 24h does not",
    async () => {
      const reminderService = new ReminderService();
      const fixedNow = new Date("2026-12-01T10:00:00.000Z");

      const deadlineExact24 = await prisma.deadline.create({
        data: {
          user_id: USER_S17_ID,
          course_id: COURSE_S17_ID,
          title: "[S17-TEST] Exact 24h boundary",
          due_at: new Date(
            fixedNow.getTime() + TWENTY_FOUR_HOURS_MS
          ),
          source: "MANUAL",
        },
      });

      const createdExact = await reminderService.scheduleForDeadline({
        deadlineId: deadlineExact24.id,
        userId: USER_S17_ID,
        dueAt: deadlineExact24.due_at,
        now: fixedNow,
      });

      assert.ok(createdExact);
      assert.equal(
        createdExact.scheduled_at.getTime(),
        fixedNow.getTime()
      );

      const deadlineUnder24 = await prisma.deadline.create({
        data: {
          user_id: USER_S17_ID,
          course_id: COURSE_S17_ID,
          title: "[S17-TEST] 1ms under 24h boundary",
          due_at: new Date(
            fixedNow.getTime() + TWENTY_FOUR_HOURS_MS - 1
          ),
          source: "MANUAL",
        },
      });

      const createdUnder = await reminderService.scheduleForDeadline({
        deadlineId: deadlineUnder24.id,
        userId: USER_S17_ID,
        dueAt: deadlineUnder24.due_at,
        now: fixedNow,
      });

      assert.equal(createdUnder, null);
    }
  );

  await t.test("Negative: Past due date creates no reminder", async () => {
    const pastDue = new Date(Date.now() - 2 * TWENTY_FOUR_HOURS_MS);

    const { status, deadlineId } = await postDeadlineForDate(
      "[S17-TEST] Past deadline",
      pastDue
    );

    assert.equal(status, 201);
    assert.ok(deadlineId);

    const reminder = await prisma.reminder.findUnique({
      where: { deadline_id: deadlineId },
    });

    assert.equal(reminder, null);
  });

  await t.test("Edge: Deadline with null due_at creates no reminder", async () => {
    const reminderService = new ReminderService();

    const noDueDeadline = await prisma.deadline.create({
      data: {
        user_id: USER_S17_ID,
        course_id: COURSE_S17_ID,
        title: "[S17-TEST] No due date",
        due_at: null,
        source: "CLASSROOM",
      },
    });

    const reminder = await reminderService.scheduleForDeadline({
      deadlineId: noDueDeadline.id,
      userId: USER_S17_ID,
      dueAt: null,
    });

    assert.equal(reminder, null);

    const count = await prisma.reminder.count({
      where: { deadline_id: noDueDeadline.id },
    });

    assert.equal(count, 0);
  });

  await t.test(
    "Integrity & Reusable Helpers: Exactly one reminder row; reschedule and cancel work",
    async () => {
      const reminderService = new ReminderService();
      const initialDue = new Date(
        Date.now() + 4 * TWENTY_FOUR_HOURS_MS
      );

      const { status, deadlineId } = await postDeadlineForDate(
        "[S17-TEST] Integrity and helpers",
        initialDue
      );

      assert.equal(status, 201);
      assert.ok(deadlineId);

      const initialRows = await prisma.reminder.findMany({
        where: { deadline_id: deadlineId },
      });

      assert.equal(initialRows.length, 1);

      const movedDue = new Date(
        Date.now() + 5 * TWENTY_FOUR_HOURS_MS
      );

      const rescheduled = await reminderService.rescheduleReminder({
        deadlineId,
        userId: USER_S17_ID,
        newDueAt: movedDue,
      });

      assert.ok(rescheduled);
      assert.equal(rescheduled.status, "PENDING");
      assert.equal(
        rescheduled.scheduled_at.getTime(),
        movedDue.getTime() - TWENTY_FOUR_HOURS_MS
      );

      const afterRescheduleRows = await prisma.reminder.findMany({
        where: { deadline_id: deadlineId },
      });

      assert.equal(afterRescheduleRows.length, 1);

      const cancelled = await reminderService.cancelReminder(deadlineId);

      assert.ok(cancelled);
      assert.equal(cancelled.status, "CANCELLED");
    }
  );
});
