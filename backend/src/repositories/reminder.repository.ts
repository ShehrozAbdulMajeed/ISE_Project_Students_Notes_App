import { Prisma, Reminder, ReminderStatus } from "@prisma/client";
import prisma from "../config/database";

export type DbClient = Prisma.TransactionClient | typeof prisma;

export interface CreateReminderData {
  deadline_id: string;
  user_id: string;
  scheduled_at: Date;
}

export interface IReminderRepository {
  createPendingReminder(
    data: CreateReminderData,
    db?: DbClient
  ): Promise<Reminder>;
  findByDeadlineId(
    deadlineId: string,
    db?: DbClient
  ): Promise<Reminder | null>;
  updateStatusByDeadlineId(
    deadlineId: string,
    status: ReminderStatus,
    db?: DbClient
  ): Promise<Reminder | null>;
  upsertPendingReminder(
    data: CreateReminderData,
    db?: DbClient
  ): Promise<Reminder>;
}

export class PrismaReminderRepository implements IReminderRepository {
  async createPendingReminder(
    data: CreateReminderData,
    db: DbClient = prisma
  ): Promise<Reminder> {
    return db.reminder.create({
      data: {
        deadline_id: data.deadline_id,
        user_id: data.user_id,
        scheduled_at: data.scheduled_at,
        status: "PENDING",
      },
    });
  }

  async findByDeadlineId(
    deadlineId: string,
    db: DbClient = prisma
  ): Promise<Reminder | null> {
    return db.reminder.findUnique({
      where: {
        deadline_id: deadlineId,
      },
    });
  }

  async updateStatusByDeadlineId(
    deadlineId: string,
    status: ReminderStatus,
    db: DbClient = prisma
  ): Promise<Reminder | null> {
    const existing = await db.reminder.findUnique({
      where: { deadline_id: deadlineId },
    });
    if (!existing) {
      return null;
    }
    return db.reminder.update({
      where: { deadline_id: deadlineId },
      data: { status },
    });
  }

  async upsertPendingReminder(
    data: CreateReminderData,
    db: DbClient = prisma
  ): Promise<Reminder> {
    return db.reminder.upsert({
      where: { deadline_id: data.deadline_id },
      create: {
        deadline_id: data.deadline_id,
        user_id: data.user_id,
        scheduled_at: data.scheduled_at,
        status: "PENDING",
      },
      update: {
        scheduled_at: data.scheduled_at,
        status: "PENDING",
      },
    });
  }
}
