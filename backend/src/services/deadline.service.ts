import {
  DeadlineViewDTO,
  sortDeadlinesChronologically,
  toDeadlineViewDTO,
} from "../domain/deadline.domain";
import { IDeadlineRepository } from "../repositories/deadline.repository";

export class DeadlineService {
  constructor(private readonly deadlineRepository: IDeadlineRepository) {}

  async listUserDeadlines(userId: string): Promise<DeadlineViewDTO[]> {
    const records = await this.deadlineRepository.findAllByUserId(userId);
    const sorted = sortDeadlinesChronologically(records);
    return sorted.map(toDeadlineViewDTO);
  }
}