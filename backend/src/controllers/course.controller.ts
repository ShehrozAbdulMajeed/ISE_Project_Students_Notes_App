import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { CourseService } from "../services/course.service";
import { validateCreateCourseInput } from "../validators/course.validator";

export class CourseController {
  constructor(private readonly courseService: CourseService) {}

  getCourses = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const courses = await this.courseService.listUserCourses(userId);
      res.status(200).json({
        success: true,
        data: courses,
      });
    } catch (error) {
      next(error);
    }
  };

  createCourse = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const validation = validateCreateCourseInput(req.body);
      if (!validation.ok) {
        res.status(400).json({
          success: false,
          message: validation.message,
        });
        return;
      }

      const course = await this.courseService.createManualCourse(
        userId,
        validation.value.name
      );
      res.status(201).json({
        success: true,
        data: course,
      });
    } catch (error) {
      next(error);
    }
  };
}
