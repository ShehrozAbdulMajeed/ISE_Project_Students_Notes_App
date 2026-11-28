import prisma from "../config/database";
import { DeadlineRecord } from "../domain/deadline.domain";
import { ReminderService } from "../services/reminder.service";

export interface CreateManualDeadlineData {
  user_id: string;
  course_id: string;
  title: string;
  due_at: Date;
}

export interface UpdateDeadlineData {
  id: string;
  user_id: string;
  course_id: string | null;
  title: string;
  due_at: Date;
}

export interface IDeadlineRepository {
  findAllByUserId(userId: string): Promise<DeadlineRecord[]>;
  findOwnedCourseById(
    courseId: string,
    userId: string
  ): Promise<{ id: string; name: string } | null>;
  findOwnedDeadlineById(
    deadlineId: string,
    userId: string
  ): Promise<DeadlineRecord | null>;
  createManualDeadline(data: CreateManualDeadlineData): Promise<DeadlineRecord>;
  updateDeadline(data: UpdateDeadlineData): Promise<DeadlineRecord>;
  completeDeadline(
    deadlineId: string,
    userId: string
  ): Promise<DeadlineRecord | null>;
  deleteDeadline(deadlineId: string, userId: string): Promise<boolean>;
}

function toDeadlineRecord(row: any): DeadlineRecord {
  return {
    id: row.id,
    user_id: row.user_id,
    course_id: row.course_id,
    course_name: row.course?.name ?? null,
    title: row.title,
    due_at: row.due_at,
    source: row.source,
    classroom_id: row.classroom_id,
    completed: row.completed,
    completed_at: row.completed_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class PrismaDeadlineRepository implements IDeadlineRepository {
  constructor(
    private readonly reminderService: ReminderService = new ReminderService()
  ) {}

  async findAllByUserId(userId: string): Promise<DeadlineRecord[]> {
    const rows = await prisma.deadline.findMany({
      where: { user_id: userId },
      include: {
        course: {
          select: { name: true },
        },
      },
      orderBy: [
        { due_at: { sort: "asc", nulls: "last" } },
        { created_at: "asc" },
      ],
    });

    return rows.map(toDeadlineRecord);
  }

  async findOwnedCourseById(
    courseId: string,
    userId: string
  ): Promise<{ id: string; name: string } | null> {
    return prisma.course.findFirst({
      where: {
        id: courseId,
        user_id: userId,
      },
      select: {
        id: true,
        name: true,
      },
    });
  }

  async findOwnedDeadlineById(
    deadlineId: string,
    userId: string
  ): Promise<DeadlineRecord | null> {
    const row = await prisma.deadline.findFirst({
      where: {
        id: deadlineId,
        user_id: userId,
      },
      include: {
        course: {
          select: { name: true },
        },
      },
    });

    return row ? toDeadlineRecord(row) : null;
  }

  async createManualDeadline(
    data: CreateManualDeadlineData
  ): Promise<DeadlineRecord> {
    return prisma.$transaction(async (tx) => {
      const created = await tx.deadline.create({
        data: {
          user_id: data.user_id,
          course_id: data.course_id,
          title: data.title,
          due_at: data.due_at,
          source: "MANUAL",
          classroom_id: null,
          completed: false,
          completed_at: null,
        },
        include: {
          course: {
            select: { name: true },
          },
        },
      });

      await this.reminderService.scheduleForDeadline(
        {
          deadlineId: created.id,
          userId: created.user_id,
          dueAt: created.due_at,
        },
        tx
      );

      return toDeadlineRecord(created);
    });
  }

  async updateDeadline(data: UpdateDeadlineData): Promise<DeadlineRecord> {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.deadline.update({
        where: { id: data.id },
        data: {
          title: data.title,
          course_id: data.course_id,
          due_at: data.due_at,
        },
        include: {
          course: {
            select: { name: true },
          },
        },
      });

      if (!updated.completed) {
        await this.reminderService.rescheduleReminder(
          {
            deadlineId: updated.id,
            userId: updated.user_id,
            newDueAt: updated.due_at,
          },
          tx
        );
      }

      return toDeadlineRecord(updated);
    });
  }

  async completeDeadline(
    deadlineId: string,
    userId: string
  ): Promise<DeadlineRecord | null> {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.deadline.findFirst({
        where: {
          id: deadlineId,
          user_id: userId,
        },
      });

      if (!existing) {
        return null;
      }

      // Preserve the original completion timestamp if already completed.
      if (!existing.completed) {
        await tx.deadline.update({
          where: { id: deadlineId },
          data: {
            completed: true,
            completed_at: new Date(),
          },
        });
      }

      // Cancel both pending and currently processing reminders.
      await this.reminderService.cancelReminder(deadlineId, tx);

      const updated = await tx.deadline.findFirst({
        where: {
          id: deadlineId,
          user_id: userId,
        },
        include: {
          course: {
            select: { name: true },
          },
        },
      });

      return updated ? toDeadlineRecord(updated) : null;
    });
  }

  async deleteDeadline(
    deadlineId: string,
    userId: string
  ): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.deadline.findFirst({
        where: {
          id: deadlineId,
          user_id: userId,
        },
        select: { id: true },
      });

      if (!existing) {
        return false;
      }

      // Cancel the reminder before deleting the deadline.
      await this.reminderService.cancelReminder(deadlineId, tx);

      const deleted = await tx.deadline.deleteMany({
        where: {
          id: deadlineId,
          user_id: userId,
        },
      });

      return deleted.count > 0;
    });
  }
}