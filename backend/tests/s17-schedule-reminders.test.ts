import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app";
import prisma from "../src/config/database";
import { ReminderService } from "../src/services/reminder.service";

const USER_A_ID = "11111111-1111-4111-8111-111111111111";
const COURSE_A_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

async function ensureBaseUserAndCourse() {
  await prisma.user.upsert({
    where: { id: USER_A_ID },
    update: {},
    create: {
      id: USER_A_ID,
      email: "tayyab.usera@example.com",
    },
  });

  await prisma.course.upsert({
    where: { id: COURSE_A_ID },
    update: {},
    create: {
      id: COURSE_A_ID,
      user_id: USER_A_ID,
      name: "Introduction to Software Engineering",
    },
  });
}

test.before(async () => {
  await ensureBaseUserAndCourse();
});

test.after(async () => {
  await prisma.reminder.deleteMany({
    where: { deadline: { title: { startsWith: "[S17-TEST]" } } },
  });
  await prisma.deadline.deleteMany({
    where: { title: { startsWith: "[S17-TEST]" } },
  });
  await prisma.$disconnect();
});

test("S17 Functional: Deadline due in 3 days creates 1 PENDING reminder exactly 24h before", async () => {
  const dueAt = new Date(Date.now() + 3 * TWENTY_FOUR_HOURS_MS);
  const res = await request(app)
    .post("/api/deadlines")
    .set("x-dev-user-id", USER_A_ID)
    .send({
      title: "[S17-TEST] Due in 3 days",
      course_id: COURSE_A_ID,
      due_at: dueAt.toISOString(),
    });

  assert.equal(res.status, 201);
  const deadlineId = res.body.deadline.id;

  const reminders = await prisma.reminder.findMany({
    where: { deadline_id: deadlineId },
  });

  assert.equal(reminders.length, 1);
  assert.equal(reminders[0].user_id, USER_A_ID);
  assert.equal(reminders[0].status, "PENDING");
  assert.equal(
    reminders[0].scheduled_at.getTime(),
    dueAt.getTime() - TWENTY_FOUR_HOURS_MS
  );
});

test("S17 BVA: Due in 25h creates reminder; due in 23h creates no catch-up reminder", async () => {
  // 25h in future -> reminder scheduled 1h from now -> created
  const dueIn25h = new Date(Date.now() + 25 * 60 * 60 * 1000);
  const res25 = await request(app)
    .post("/api/deadlines")
    .set("x-dev-user-id", USER_A_ID)
    .send({
      title: "[S17-TEST] Due in 25h",
      course_id: COURSE_A_ID,
      due_at: dueIn25h.toISOString(),
    });

  assert.equal(res25.status, 201);
  const reminder25 = await prisma.reminder.findUnique({
    where: { deadline_id: res25.body.deadline.id },
  });
  assert.ok(reminder25);
  assert.equal(reminder25.status, "PENDING");

  // 23h in future -> due_at - 24h is 1h in the past -> no catch-up reminder
  const dueIn23h = new Date(Date.now() + 23 * 60 * 60 * 1000);
  const res23 = await request(app)
    .post("/api/deadlines")
    .set("x-dev-user-id", USER_A_ID)
    .send({
      title: "[S17-TEST] Due in 23h",
      course_id: COURSE_A_ID,
      due_at: dueIn23h.toISOString(),
    });

  assert.equal(res23.status, 201);
  const reminder23 = await prisma.reminder.findUnique({
    where: { deadline_id: res23.body.deadline.id },
  });
  assert.equal(reminder23, null);
});

test("S17 BVA Exact 24h boundary: scheduled_at == now creates reminder; 1ms under 24h does not", async () => {
  const reminderService = new ReminderService();
  const fixedNow = new Date("2026-12-01T10:00:00.000Z");

  const deadlineExact24 = await prisma.deadline.create({
    data: {
      user_id: USER_A_ID,
      course_id: COURSE_A_ID,
      title: "[S17-TEST] Exact 24h boundary",
      due_at: new Date(fixedNow.getTime() + TWENTY_FOUR_HOURS_MS),
      source: "MANUAL",
    },
  });

  const createdExact = await reminderService.scheduleForDeadline({
    deadlineId: deadlineExact24.id,
    userId: USER_A_ID,
    dueAt: deadlineExact24.due_at,
    now: fixedNow,
  });
  assert.ok(createdExact);
  assert.equal(createdExact.scheduled_at.getTime(), fixedNow.getTime());

  const deadlineUnder24 = await prisma.deadline.create({
    data: {
      user_id: USER_A_ID,
      course_id: COURSE_A_ID,
      title: "[S17-TEST] 1ms under 24h boundary",
      due_at: new Date(fixedNow.getTime() + TWENTY_FOUR_HOURS_MS - 1),
      source: "MANUAL",
    },
  });

  const createdUnder = await reminderService.scheduleForDeadline({
    deadlineId: deadlineUnder24.id,
    userId: USER_A_ID,
    dueAt: deadlineUnder24.due_at,
    now: fixedNow,
  });
  assert.equal(createdUnder, null);
});

test("S17 Negative: Past due date creates no reminder", async () => {
  const pastDue = new Date(Date.now() - 2 * TWENTY_FOUR_HOURS_MS);
  const res = await request(app)
    .post("/api/deadlines")
    .set("x-dev-user-id", USER_A_ID)
    .send({
      title: "[S17-TEST] Past deadline",
      course_id: COURSE_A_ID,
      due_at: pastDue.toISOString(),
    });

  assert.equal(res.status, 201);
  const reminder = await prisma.reminder.findUnique({
    where: { deadline_id: res.body.deadline.id },
  });
  assert.equal(reminder, null);
});

test("S17 Edge: Deadline with null due_at creates no reminder", async () => {
  const reminderService = new ReminderService();
  const noDueDeadline = await prisma.deadline.create({
    data: {
      user_id: USER_A_ID,
      course_id: COURSE_A_ID,
      title: "[S17-TEST] No due date",
      due_at: null,
      source: "CLASSROOM",
    },
  });

  const reminder = await reminderService.scheduleForDeadline({
    deadlineId: noDueDeadline.id,
    userId: USER_A_ID,
    dueAt: null,
  });

  assert.equal(reminder, null);
  const count = await prisma.reminder.count({
    where: { deadline_id: noDueDeadline.id },
  });
  assert.equal(count, 0);
});

test("S17 Integrity & Reusable Helpers: Exactly one reminder row per deadline; reschedule and cancel work", async () => {
  const reminderService = new ReminderService();
  const initialDue = new Date(Date.now() + 4 * TWENTY_FOUR_HOURS_MS);

  const res = await request(app)
    .post("/api/deadlines")
    .set("x-dev-user-id", USER_A_ID)
    .send({
      title: "[S17-TEST] Integrity and helpers",
      course_id: COURSE_A_ID,
      due_at: initialDue.toISOString(),
    });

  assert.equal(res.status, 201);
  const deadlineId = res.body.deadline.id;

  const initialRows = await prisma.reminder.findMany({
    where: { deadline_id: deadlineId },
  });
  assert.equal(initialRows.length, 1);

  // Reschedule to 5 days out -> still 1 row, updated scheduled_at
  const movedDue = new Date(Date.now() + 5 * TWENTY_FOUR_HOURS_MS);
  const rescheduled = await reminderService.rescheduleReminder({
    deadlineId,
    userId: USER_A_ID,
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

  // Cancel reminder -> status becomes CANCELLED
  const cancelled = await reminderService.cancelReminder(deadlineId);
  assert.ok(cancelled);
  assert.equal(cancelled.status, "CANCELLED");
});
