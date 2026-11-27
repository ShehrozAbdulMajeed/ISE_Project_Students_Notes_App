import { Request, Response, NextFunction } from "express";
import { DeadlineService } from "../services/deadline.service";

export class DeadlineController {
  constructor(private readonly deadlineService: DeadlineService) {}

  getDeadlines = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const deadlines = await this.deadlineService.listUserDeadlines(req.user.id);

      res.status(200).json({
        success: true,
        data: deadlines,
      });
    } catch (error) {
      next(error);
    }
  };
}