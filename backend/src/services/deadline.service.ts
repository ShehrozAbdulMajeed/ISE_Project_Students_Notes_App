import {
  DeadlineViewDTO,
  sortDeadlinesChronologically,
  toDeadlineViewDTO,
} from "../domain/deadline.domain";
import {
  DeadlineFilters,
  IDeadlineRepository,
} from "../repositories/deadline.repository";
import {
  ValidatedCreateDeadlineInput,
  ValidatedToggleCompleteInput,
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

  async listUserDeadlines(
    userId: string,
    filters: DeadlineFilters = {}
  ): Promise<DeadlineViewDTO[]> {
    const records = await this.deadlineRepository.findAllByUserId(
      userId,
      filters
    );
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

  async toggleDeadlineComplete(
    userId: string,
    deadlineId: string,
    input: ValidatedToggleCompleteInput
  ): Promise<DeadlineViewDTO> {
    const existing = await this.deadlineRepository.findOwnedDeadlineById(
      deadlineId,
      userId
    );

    if (!existing) {
      throw new DeadlineNotFoundOrForbiddenError();
    }

    const nextCompleted =
      input.completed !== undefined ? input.completed : !existing.completed;

    const updated = await this.deadlineRepository.setDeadlineCompletion(
      existing.id,
      nextCompleted
    );

    return toDeadlineViewDTO(updated);
  }

  async deleteDeadline(userId: string, deadlineId: string): Promise<void> {
    const existing = await this.deadlineRepository.findOwnedDeadlineById(
      deadlineId,
      userId
    );

    if (!existing) {
      throw new DeadlineNotFoundOrForbiddenError();
    }

    await this.deadlineRepository.deleteDeadline(existing.id);
  }
}