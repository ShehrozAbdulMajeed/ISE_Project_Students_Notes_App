import prisma from "../config/database";
import { DeadlineRecord } from "../domain/deadline.domain";

export interface IDeadlineRepository {
  findAllByUserId(userId: string): Promise<DeadlineRecord[]>;
}

export class PrismaDeadlineRepository implements IDeadlineRepository {
  async findAllByUserId(userId: string): Promise<DeadlineRecord[]> {
    const rows = await prisma.deadline.findMany({
      where: {
        user_id: userId,
      },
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
}