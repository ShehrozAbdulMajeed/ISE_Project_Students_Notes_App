import { test } from "node:test";
import assert from "node:assert/strict";

import {
  ClaimedReminder,
  ReminderDeliveryContext,
} from "../src/repositories/reminder.repository";
import { ReminderWorker } from "../src/workers/reminder.worker";

class FakeReminderRepository {
  events: string[] = [];
  statuses: Array<{ id: string; status: "PENDING" | "SENT" | "CANCELLED" }> = [];
  deletedTokens: string[] = [];

  reminders: ClaimedReminder[] = [
    {
      id: "reminder-1",
      deadline_id: "deadline-1",
      user_id: "user-1",
    },
  ];

  context: ReminderDeliveryContext = {
    status: "PROCESSING",
    deadline: {
      id: "deadline-1",
      title: "Software Engineering Assignment",
      due_at: new Date(Date.now() + 48 * 60 * 60 * 1000),
      completed: false,
    },
    tokens: ["test-token"],
  };

  async recoverStaleProcessing() {
    this.events.push("recover");
    return 0;
  }

  async claimDueReminders() {
    this.events.push("claim");
    return this.reminders;
  }

  async getDeliveryContext() {
    return this.context;
  }

  async updateClaimedStatus(
    id: string,
    status: "PENDING" | "SENT" | "CANCELLED"
  ) {
    this.statuses.push({ id, status });
  }

  async deletePushToken(token: string) {
    this.deletedTokens.push(token);
  }
}

class FakePushSender {
  error: unknown = null;
  sentTokens: string[] = [];

  async sendToDevice(token: string) {
    if (this.error) throw this.error;
    this.sentTokens.push(token);
  }
}

test("S18: successful push delivery marks reminder SENT", async () => {
  const repository = new FakeReminderRepository();
  const sender = new FakePushSender();

  const worker = new ReminderWorker(repository, sender);
  await worker.processDueReminders();

  assert.deepEqual(sender.sentTokens, ["test-token"]);
  assert.deepEqual(repository.statuses, [
    { id: "reminder-1", status: "SENT" },
  ]);
});

test("S18: temporary FCM failure returns reminder to PENDING", async () => {
  const repository = new FakeReminderRepository();
  const sender = new FakePushSender();

  sender.error = { code: "messaging/server-unavailable" };

  const worker = new ReminderWorker(repository, sender);
  await worker.processDueReminders();

  assert.deepEqual(repository.statuses, [
    { id: "reminder-1", status: "PENDING" },
  ]);
  assert.deepEqual(repository.deletedTokens, []);
});

test("S18: invalid FCM token is removed and reminder remains PENDING", async () => {
  const repository = new FakeReminderRepository();
  const sender = new FakePushSender();

  sender.error = {
    code: "messaging/registration-token-not-registered",
  };

  const worker = new ReminderWorker(repository, sender);
  await worker.processDueReminders();

  assert.deepEqual(repository.deletedTokens, ["test-token"]);
  assert.deepEqual(repository.statuses, [
    { id: "reminder-1", status: "PENDING" },
  ]);
});

test("S18: reminder without registered devices remains PENDING", async () => {
  const repository = new FakeReminderRepository();
  const sender = new FakePushSender();

  repository.context.tokens = [];

  const worker = new ReminderWorker(repository, sender);
  await worker.processDueReminders();

  assert.deepEqual(sender.sentTokens, []);
  assert.deepEqual(repository.statuses, [
    { id: "reminder-1", status: "PENDING" },
  ]);
});

test("S18: stale processing recovery runs before reminders are claimed", async () => {
  const repository = new FakeReminderRepository();
  const sender = new FakePushSender();

  const worker = new ReminderWorker(repository, sender);
  await worker.processDueReminders();

  assert.deepEqual(repository.events, ["recover", "claim"]);
});

test("S18: completed deadline cancels its processing reminder", async () => {
  const repository = new FakeReminderRepository();
  const sender = new FakePushSender();

  repository.context.deadline.completed = true;

  const worker = new ReminderWorker(repository, sender);
  await worker.processDueReminders();

  assert.deepEqual(sender.sentTokens, []);
  assert.deepEqual(repository.statuses, [
    { id: "reminder-1", status: "CANCELLED" },
  ]);
});

test("S18: deadline without a due date cancels its processing reminder", async () => {
  const repository = new FakeReminderRepository();
  const sender = new FakePushSender();

  repository.context.deadline.due_at = null;

  const worker = new ReminderWorker(repository, sender);
  await worker.processDueReminders();

  assert.deepEqual(sender.sentTokens, []);
  assert.deepEqual(repository.statuses, [
    { id: "reminder-1", status: "CANCELLED" },
  ]);
});