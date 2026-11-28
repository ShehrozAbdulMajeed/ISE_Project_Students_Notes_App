import { CourseItemDTO, ICourseRepository } from "../repositories/course.repository";

export class CourseService {
  constructor(private readonly courseRepository: ICourseRepository) {}

  async listUserCourses(userId: string): Promise<CourseItemDTO[]> {
    return this.courseRepository.findAllByUserId(userId);
  }

  async createManualCourse(userId: string, name: string): Promise<CourseItemDTO> {
    return this.courseRepository.createManualCourse(userId, name);
  }
}
