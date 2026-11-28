import { Prisma, Reminder, ReminderStatus } from "@prisma/client";
import prisma from "../config/database";

export type DbClient = Prisma.TransactionClient | typeof prisma;

export interface CreateReminderData {
  deadline_id: string;
  user_id: string;
  scheduled_at: Date;
}

export interface ClaimedReminder {
  id: string;
  deadline_id: string;
  user_id: string;
}

export interface ReminderDeliveryContext {
  status: ReminderStatus;
  deadline: {
    id: string;
    title: string;
    due_at: Date | null;
    completed: boolean;
  };
  tokens: string[];
}

export interface IReminderRepository {
  createPendingReminder(data: CreateReminderData, db?: DbClient): Promise<Reminder>;
  findByDeadlineId(deadlineId: string, db?: DbClient): Promise<Reminder | null>;
  updateStatusByDeadlineId(
    deadlineId: string,
    status: ReminderStatus,
    db?: DbClient
  ): Promise<Reminder | null>;
  upsertPendingReminder(data: CreateReminderData, db?: DbClient): Promise<Reminder>;
  getPushTokensByUserId(userId: string, db?: DbClient): Promise<string[]>;
}

export class PrismaReminderRepository implements IReminderRepository {
  async createPendingReminder(data: CreateReminderData, db: DbClient = prisma) {
    return db.reminder.create({
      data: {
        deadline_id: data.deadline_id,
        user_id: data.user_id,
        scheduled_at: data.scheduled_at,
        status: "PENDING",
      },
    });
  }

  async findByDeadlineId(deadlineId: string, db: DbClient = prisma) {
    return db.reminder.findUnique({
      where: { deadline_id: deadlineId },
    });
  }

  async updateStatusByDeadlineId(
    deadlineId: string,
    status: ReminderStatus,
    db: DbClient = prisma
  ) {
    const existing = await db.reminder.findUnique({
      where: { deadline_id: deadlineId },
    });

    if (!existing) return null;

    return db.reminder.update({
      where: { deadline_id: deadlineId },
      data: {
        status,
        processing_at: null,
      },
    });
  }

  async upsertPendingReminder(data: CreateReminderData, db: DbClient = prisma) {
    return db.reminder.upsert({
      where: { deadline_id: data.deadline_id },
      create: {
        deadline_id: data.deadline_id,
        user_id: data.user_id,
        scheduled_at: data.scheduled_at,
        status: "PENDING",
      },
      update: {
        user_id: data.user_id,
        scheduled_at: data.scheduled_at,
        status: "PENDING",
        processing_at: null,
      },
    });
  }

  async getPushTokensByUserId(userId: string, db: DbClient = prisma) {
    const subscriptions = await db.pushSubscription.findMany({
      where: { userId },
      select: { token: true },
    });

    return subscriptions.map((subscription) => subscription.token);
  }

async recoverStaleProcessing(): Promise<number> {
  const result = await prisma.reminder.updateMany({
    where: {
      status: "PROCESSING",
      processing_at: {
        lte: new Date(Date.now() - 5 * 60 * 1000),
      },
    },
    data: {
      status: "PENDING",
      processing_at: null,
    },
  });

  if (result.count > 0) {
    console.warn(
      `Recovered ${result.count} reminder(s) stuck in PROCESSING for over 5 minutes.`
    );
  }

  return result.count;
}

  async claimDueReminders(limit = 50): Promise<ClaimedReminder[]> {
    return prisma.$transaction(async (tx) => {
      return tx.$queryRaw<ClaimedReminder[]>`
        WITH due_reminders AS (
          SELECT r."id"
          FROM "Reminder" r
          INNER JOIN "Deadline" d
            ON d."id" = r."deadline_id"
          WHERE r."status" = 'PENDING'
            AND r."scheduled_at" <= NOW()
            AND d."completed" = false
            AND d."due_at" IS NOT NULL
            AND d."due_at" > NOW()
          ORDER BY r."scheduled_at" ASC
          LIMIT ${limit}
          FOR UPDATE OF r SKIP LOCKED
        )
        UPDATE "Reminder" r
        SET
          "status" = 'PROCESSING',
          "processing_at" = NOW(),
          "updated_at" = NOW()
        FROM due_reminders
        WHERE r."id" = due_reminders."id"
        RETURNING
          r."id",
          r."deadline_id",
          r."user_id"
      `;
    });
  }

  async getDeliveryContext(
    reminderId: string
  ): Promise<ReminderDeliveryContext | null> {
    const reminder = await prisma.reminder.findUnique({
      where: { id: reminderId },
      include: {
        deadline: true,
        user: {
          include: {
            pushSubscriptions: {
              select: { token: true },
            },
          },
        },
      },
    });

    if (!reminder) return null;

    return {
      status: reminder.status,
      deadline: {
        id: reminder.deadline.id,
        title: reminder.deadline.title,
        due_at: reminder.deadline.due_at,
        completed: reminder.deadline.completed,
      },
      tokens: reminder.user.pushSubscriptions.map((item) => item.token),
    };
  }

  async updateClaimedStatus(
    reminderId: string,
    status: "PENDING" | "SENT" | "CANCELLED"
  ): Promise<void> {
    await prisma.reminder.updateMany({
      where: {
        id: reminderId,
        status: "PROCESSING",
      },
      data: {
        status,
        processing_at: null,
      },
    });
  }

  async deletePushToken(token: string): Promise<void> {
    await prisma.pushSubscription.deleteMany({
      where: { token },
    });
  }
}