import {
  DeadlineViewDTO,
  sortDeadlinesChronologically,
  toDeadlineViewDTO,
} from "../domain/deadline.domain";
import { IDeadlineRepository } from "../repositories/deadline.repository";
import { ValidatedCreateDeadlineInput } from "../validators/deadline.validator";

export class CourseNotFoundOrForbiddenError extends Error {
  constructor() {
    super("Course not found or does not belong to the authenticated user.");
    this.name = "CourseNotFoundOrForbiddenError";
  }
}

export class DeadlineService {
  constructor(private readonly deadlineRepository: IDeadlineRepository) {}

  async listUserDeadlines(userId: string): Promise<DeadlineViewDTO[]> {
    const records = await this.deadlineRepository.findAllByUserId(userId);
    const sorted = sortDeadlinesChronologically(records);
    return sorted.map(toDeadlineViewDTO);
  }

  async createManualDeadline(
    userId: string,
    input: ValidatedCreateDeadlineInput
  ): Promise<DeadlineViewDTO> {
    const ownedCourse = await this.deadlineRepository.findOwnedCourseById(
      input.course_id,
      userId
    );

    if (!ownedCourse) {
      throw new CourseNotFoundOrForbiddenError();
    }

    const created = await this.deadlineRepository.createManualDeadline({
      user_id: userId,
      course_id: ownedCourse.id,
      title: input.title,
      due_at: input.due_at,
    });

    return toDeadlineViewDTO(created);
  }
}
