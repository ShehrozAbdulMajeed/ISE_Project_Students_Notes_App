import prisma from "../config/database";

export interface CourseItemDTO {
  id: string;
  name: string;
  classroomId: string | null;
}

export interface ICourseRepository {
  findAllByUserId(userId: string): Promise<CourseItemDTO[]>;
  createManualCourse(userId: string, name: string): Promise<CourseItemDTO>;
}

export class PrismaCourseRepository implements ICourseRepository {
  async findAllByUserId(userId: string): Promise<CourseItemDTO[]> {
    const rows = await prisma.course.findMany({
      where: { user_id: userId },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        classroom_id: true,
      },
    });

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      classroomId: r.classroom_id,
    }));
  }

  async createManualCourse(userId: string, name: string): Promise<CourseItemDTO> {
    const created = await prisma.course.create({
      data: {
        user_id: userId,
        name,
        classroom_id: null,
      },
      select: {
        id: true,
        name: true,
        classroom_id: true,
      },
    });

    return {
      id: created.id,
      name: created.name,
      classroomId: created.classroom_id,
    };
  }
}
