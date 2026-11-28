import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import {
  CourseNotFoundOrForbiddenError,
  DeadlineService,
} from "../services/deadline.service";
import { validateCreateDeadlineInput } from "../validators/deadline.validator";

export class DeadlineController {
  constructor(private readonly deadlineService: DeadlineService) {}

  getDeadlines = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const deadlines = await this.deadlineService.listUserDeadlines(userId);

      res.status(200).json({
        success: true,
        data: deadlines,
      });
    } catch (error) {
      next(error);
    }
  };

  createDeadline = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const validation = validateCreateDeadlineInput(req.body);

      if (!validation.ok) {
        res.status(400).json({
          success: false,
          message: validation.message,
        });
        return;
      }

      const created = await this.deadlineService.createManualDeadline(
        userId,
        validation.value
      );

      res.status(201).json({
        success: true,
        data: created,
      });
    } catch (error) {
      if (error instanceof CourseNotFoundOrForbiddenError) {
        res.status(404).json({
          success: false,
          message: error.message,
        });
        return;
      }
      next(error);
    }
  };
}
