import {
  DeadlineViewDTO,
  sortDeadlinesChronologically,
  toDeadlineViewDTO,
} from "../domain/deadline.domain";
import { IDeadlineRepository } from "../repositories/deadline.repository";
import {
  ValidatedCreateDeadlineInput,
  ValidatedUpdateDeadlineInput,
} from "../validators/deadline.validator";

export class CourseNotFoundOrForbiddenError extends Error {
  constructor() {
    super("Course not found or does not belong to the authenticated user.");
    this.name = "CourseNotFoundOrForbiddenError";
  }
}

export class DeadlineNotFoundOrForbiddenError extends Error {
  constructor() {
    super("Deadline not found or does not belong to the authenticated user.");
    this.name = "DeadlineNotFoundOrForbiddenError";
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

  async editDeadline(
    userId: string,
    deadlineId: string,
    input: ValidatedUpdateDeadlineInput
  ): Promise<DeadlineViewDTO> {
    const existing = await this.deadlineRepository.findOwnedDeadlineById(
      deadlineId,
      userId
    );

    if (!existing) {
      throw new DeadlineNotFoundOrForbiddenError();
    }

    let targetCourseId: string | null = null;

    if (input.course_id !== null) {
      const ownedCourse = await this.deadlineRepository.findOwnedCourseById(
        input.course_id,
        userId
      );

      if (!ownedCourse) {
        throw new CourseNotFoundOrForbiddenError();
      }

      targetCourseId = ownedCourse.id;
    }

    const updated = await this.deadlineRepository.updateDeadline({
      id: existing.id,
      user_id: userId,
      course_id: targetCourseId,
      title: input.title,
      due_at: input.due_at,
    });

    return toDeadlineViewDTO(updated);
  }

  async completeDeadline(
    userId: string,
    deadlineId: string
  ): Promise<DeadlineViewDTO> {
    const completed = await this.deadlineRepository.completeDeadline(
      deadlineId,
      userId
    );

    if (!completed) {
      throw new DeadlineNotFoundOrForbiddenError();
    }

    return toDeadlineViewDTO(completed);
  }

  async deleteDeadline(
    userId: string,
    deadlineId: string
  ): Promise<void> {
    const deleted = await this.deadlineRepository.deleteDeadline(
      deadlineId,
      userId
    );

    if (!deleted) {
      throw new DeadlineNotFoundOrForbiddenError();
    }
  }
}