import { Reminder } from "@prisma/client";
import {
  DbClient,
  IReminderRepository,
  PrismaReminderRepository,
} from "../repositories/reminder.repository";

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export function calculateReminderScheduledAt(
  dueAt: Date | null | undefined,
  now: Date = new Date()
): Date | null {
  if (!dueAt) {
    return null;
  }

  // No reminder if deadline is already past
  if (dueAt.getTime() <= now.getTime()) {
    return null;
  }

  const scheduledAt = new Date(dueAt.getTime() - TWENTY_FOUR_HOURS_MS);

  // No catch-up reminder if (due_at - 24h) is already in the past
  if (scheduledAt.getTime() < now.getTime()) {
    return null;
  }

  return scheduledAt;
}

export class ReminderService {
  constructor(
    private readonly reminderRepository: IReminderRepository = new PrismaReminderRepository()
  ) {}

  async scheduleForDeadline(
    params: {
      deadlineId: string;
      userId: string;
      dueAt: Date | null | undefined;
      now?: Date;
    },
    db?: DbClient
  ): Promise<Reminder | null> {
    const scheduledAt = calculateReminderScheduledAt(
      params.dueAt,
      params.now ?? new Date()
    );

    if (!scheduledAt) {
      return null;
    }

    return this.reminderRepository.createPendingReminder(
      {
        deadline_id: params.deadlineId,
        user_id: params.userId,
        scheduled_at: scheduledAt,
      },
      db
    );
  }

  // Reusable helper for S06 (Edit deadline) - not wired yet
  async rescheduleReminder(
    params: {
      deadlineId: string;
      userId: string;
      newDueAt: Date | null | undefined;
      now?: Date;
    },
    db?: DbClient
  ): Promise<Reminder | null> {
    const existing = await this.reminderRepository.findByDeadlineId(
      params.deadlineId,
      db
    );
    const nextScheduledAt = calculateReminderScheduledAt(
      params.newDueAt,
      params.now ?? new Date()
    );

    if (!nextScheduledAt) {
      if (existing && existing.status === "PENDING") {
        return this.reminderRepository.updateStatusByDeadlineId(
          params.deadlineId,
          "CANCELLED",
          db
        );
      }
      return null;
    }

    return this.reminderRepository.upsertPendingReminder(
      {
        deadline_id: params.deadlineId,
        user_id: params.userId,
        scheduled_at: nextScheduledAt,
      },
      db
    );
  }

  // Reusable helper for S07 (Delete) and S08 (Complete) - not wired yet
  async cancelReminder(
    deadlineId: string,
    db?: DbClient
  ): Promise<Reminder | null> {
    const existing = await this.reminderRepository.findByDeadlineId(
      deadlineId,
      db
    );
    if (!existing || existing.status !== "PENDING") {
      return existing;
    }
    return this.reminderRepository.updateStatusByDeadlineId(
      deadlineId,
      "CANCELLED",
      db
    );
  }
}
