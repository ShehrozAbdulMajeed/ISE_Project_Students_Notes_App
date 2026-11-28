import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import {
  CourseNotFoundOrForbiddenError,
  DeadlineNotFoundOrForbiddenError,
  DeadlineService,
} from "../services/deadline.service";
import {
  isValidUuid,
  validateCreateDeadlineInput,
  validateUpdateDeadlineInput,
} from "../validators/deadline.validator";

export class DeadlineController {
  constructor(private readonly deadlineService: DeadlineService) {}

  getDeadlines = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const deadlines = await this.deadlineService.listUserDeadlines(
        req.user!.id
      );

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
      const validation = validateCreateDeadlineInput(req.body);

      if (!validation.ok) {
        res.status(400).json({
          success: false,
          message: validation.message,
        });
        return;
      }

      const created = await this.deadlineService.createManualDeadline(
        req.user!.id,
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

  updateDeadline = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = req.params;

      if (!isValidUuid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid deadline id format.",
        });
        return;
      }

      const validation = validateUpdateDeadlineInput(req.body);

      if (!validation.ok) {
        res.status(400).json({
          success: false,
          message: validation.message,
        });
        return;
      }

      const updated = await this.deadlineService.editDeadline(
        req.user!.id,
        id.trim(),
        validation.value
      );

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      if (
        error instanceof DeadlineNotFoundOrForbiddenError ||
        error instanceof CourseNotFoundOrForbiddenError
      ) {
        res.status(404).json({
          success: false,
          message: error.message,
        });
        return;
      }

      next(error);
    }
  };

  completeDeadline = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = req.params;

      if (!isValidUuid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid deadline id format.",
        });
        return;
      }

      const completed = await this.deadlineService.completeDeadline(
        req.user!.id,
        id.trim()
      );

      res.status(200).json({
        success: true,
        data: completed,
        message: "Deadline marked as completed.",
      });
    } catch (error) {
      if (error instanceof DeadlineNotFoundOrForbiddenError) {
        res.status(404).json({
          success: false,
          message: error.message,
        });
        return;
      }

      next(error);
    }
  };

  deleteDeadline = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = req.params;

      if (!isValidUuid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid deadline id format.",
        });
        return;
      }

      await this.deadlineService.deleteDeadline(
        req.user!.id,
        id.trim()
      );

      res.status(200).json({
        success: true,
        message: "Deadline deleted successfully.",
      });
    } catch (error) {
      if (error instanceof DeadlineNotFoundOrForbiddenError) {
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