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
  validateToggleCompleteInput,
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

  updateDeadline = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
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
        userId,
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

  toggleComplete = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      if (!isValidUuid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid deadline id format.",
        });
        return;
      }

      const validation = validateToggleCompleteInput(req.body);
      if (!validation.ok) {
        res.status(400).json({
          success: false,
          message: validation.message,
        });
        return;
      }

      const updated = await this.deadlineService.toggleDeadlineComplete(
        userId,
        id.trim(),
        validation.value
      );

      res.status(200).json({
        success: true,
        data: updated,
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
      const userId = req.user!.id;
      const { id } = req.params;

      if (!isValidUuid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid deadline id format.",
        });
        return;
      }

      const cleanId = id.trim();
      await this.deadlineService.deleteDeadline(userId, cleanId);

      res.status(200).json({
        success: true,
        data: { id: cleanId },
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