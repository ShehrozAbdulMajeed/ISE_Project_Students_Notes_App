import {
  ClaimedReminder,
  ReminderDeliveryContext,
  PrismaReminderRepository,
} from "../repositories/reminder.repository";
import { PushNotificationService } from "../services/push-notification.service";

const POLLING_INTERVAL_MS = 60_000;

interface ReminderWorkerRepository {
  recoverStaleProcessing(): Promise<number>;
  claimDueReminders(limit?: number): Promise<ClaimedReminder[]>;
  getDeliveryContext(
    reminderId: string
  ): Promise<ReminderDeliveryContext | null>;
  updateClaimedStatus(
    reminderId: string,
    status: "PENDING" | "SENT" | "CANCELLED"
  ): Promise<void>;
  deletePushToken(token: string): Promise<void>;
}

interface PushSender {
  sendToDevice(
    token: string,
    notification: {
      title: string;
      body: string;
      deadlineId: string;
    }
  ): Promise<void>;
}

export class ReminderWorker {
  private running = false;

  constructor(
    private readonly repository: ReminderWorkerRepository =
      new PrismaReminderRepository(),
    private readonly pushSender: PushSender = new PushNotificationService()
  ) {}

  async processDueReminders(): Promise<void> {
    if (this.running) return;

    this.running = true;

    try {
      // Recover abandoned claims before looking for due reminders.
      await this.repository.recoverStaleProcessing();

      const reminders = await this.repository.claimDueReminders(50);

      for (const reminder of reminders) {
        await this.deliverReminder(reminder.id);
      }
    } catch (error) {
      console.error("Reminder worker polling error:", error);
    } finally {
      this.running = false;
    }
  }

  private async deliverReminder(reminderId: string): Promise<void> {
    const context = await this.repository.getDeliveryContext(reminderId);

    if (!context || context.status !== "PROCESSING") return;

    if (
  context.deadline.completed ||
  !context.deadline.due_at ||
  context.deadline.due_at.getTime() <= Date.now()
) {
  await this.repository.updateClaimedStatus(reminderId, "CANCELLED");
  return;
}

    if (context.tokens.length === 0) {
      console.warn(
        `Reminder ${reminderId} has no registered push devices. It will be retried.`
      );
      await this.repository.updateClaimedStatus(reminderId, "PENDING");
      return;
    }

    let successfulSends = 0;
    let temporaryFailures = 0;

    for (const token of context.tokens) {
      try {
        await this.pushSender.sendToDevice(token, {
          title: "Upcoming deadline",
          body: `${context.deadline.title} is due in approximately 24 hours.`,
          deadlineId: context.deadline.id,
        });

        successfulSends++;
      } catch (error) {
        const code =
          typeof error === "object" &&
          error !== null &&
          "code" in error
            ? String(error.code)
            : "unknown";

        if (
          code === "messaging/invalid-registration-token" ||
          code === "messaging/registration-token-not-registered"
        ) {
          console.error(
            `Permanent FCM token error (${code}). Removing unusable token.`
          );

          await this.repository.deletePushToken(token);
        } else {
          temporaryFailures++;

          console.error(
            `Temporary FCM delivery failure for reminder ${reminderId}:`,
            error
          );
        }
      }
    }

    if (temporaryFailures > 0 || successfulSends === 0) {
      await this.repository.updateClaimedStatus(reminderId, "PENDING");
      return;
    }

    await this.repository.updateClaimedStatus(reminderId, "SENT");
  }
}

export function startReminderWorker(): void {
  const worker = new ReminderWorker();

  void worker.processDueReminders();

  setInterval(() => {
    void worker.processDueReminders();
  }, POLLING_INTERVAL_MS);

  console.log("Reminder worker started (polling every 60 seconds).");
}