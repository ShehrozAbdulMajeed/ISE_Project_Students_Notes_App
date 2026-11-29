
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

export interface DeadlineFilters {
  courseId?: string;
  from?: Date;
  to?: Date;
}

export interface IDeadlineRepository {
  findAllByUserId(
    userId: string,
    filters?: DeadlineFilters
  ): Promise<DeadlineRecord[]>;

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

  setDeadlineCompletion(
    deadlineId: string,
    completed: boolean
  ): Promise<DeadlineRecord>;

  deleteDeadline(deadlineId: string): Promise<void>;
}

export class PrismaDeadlineRepository implements IDeadlineRepository {
  constructor(
    private readonly reminderService: ReminderService = new ReminderService()
  ) {}

  async findAllByUserId(
    userId: string,
    filters: DeadlineFilters = {}
  ): Promise<DeadlineRecord[]> {
    const where = {
      user_id: userId,
      ...(filters.courseId ? { course_id: filters.courseId } : {}),
      ...(filters.from || filters.to
        ? {
            due_at: {
              ...(filters.from ? { gte: filters.from } : {}),
              ...(filters.to ? { lte: filters.to } : {}),
            },
          }
        : {}),
    };

    const rows = await prisma.deadline.findMany({
      where,
      include: {
        course: {
          select: {
            name: true,
          },
        },
      },
      orderBy: [
        { due_at: { sort: "asc", nulls: "last" } },
        { created_at: "asc" },
      ],
    });

    return rows.map((row) => ({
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
    }));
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
          select: {
            name: true,
          },
        },
      },
    });

    if (!row) return null;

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
            select: {
              name: true,
            },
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

      return {
        id: created.id,
        user_id: created.user_id,
        course_id: created.course_id,
        course_name: created.course?.name ?? null,
        title: created.title,
        due_at: created.due_at,
        source: created.source,
        classroom_id: created.classroom_id,
        completed: created.completed,
        completed_at: created.completed_at,
        created_at: created.created_at,
        updated_at: created.updated_at,
      };
    });
  }

  async updateDeadline(data: UpdateDeadlineData): Promise<DeadlineRecord> {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.deadline.update({
        where: {
          id: data.id,
        },
        data: {
          title: data.title,
          course_id: data.course_id,
          due_at: data.due_at,
        },
        include: {
          course: {
            select: {
              name: true,
            },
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

      return {
        id: updated.id,
        user_id: updated.user_id,
        course_id: updated.course_id,
        course_name: updated.course?.name ?? null,
        title: updated.title,
        due_at: updated.due_at,
        source: updated.source,
        classroom_id: updated.classroom_id,
        completed: updated.completed,
        completed_at: updated.completed_at,
        created_at: updated.created_at,
        updated_at: updated.updated_at,
      };
    });
  }

  async setDeadlineCompletion(
    deadlineId: string,
    completed: boolean
  ): Promise<DeadlineRecord> {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.deadline.update({
        where: {
          id: deadlineId,
        },
        data: {
          completed,
          completed_at: completed ? new Date() : null,
        },
        include: {
          course: {
            select: {
              name: true,
            },
          },
        },
      });

      if (completed) {
        await this.reminderService.cancelReminder(updated.id, tx);
      } else {
        await this.reminderService.rescheduleReminder(
          {
            deadlineId: updated.id,
            userId: updated.user_id,
            newDueAt: updated.due_at,
          },
          tx
        );
      }

      return {
        id: updated.id,
        user_id: updated.user_id,
        course_id: updated.course_id,
        course_name: updated.course?.name ?? null,
        title: updated.title,
        due_at: updated.due_at,
        source: updated.source,
        classroom_id: updated.classroom_id,
        completed: updated.completed,
        completed_at: updated.completed_at,
        created_at: updated.created_at,
        updated_at: updated.updated_at,
      };
    });
  }

  async deleteDeadline(deadlineId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await this.reminderService.cancelReminder(deadlineId, tx);
      await tx.deadline.delete({
        where: {
          id: deadlineId,
        },
      });
    });
  }
}
