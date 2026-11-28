import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { PrismaCourseRepository } from "../repositories/course.repository";
import { CourseService } from "../services/course.service";
import { CourseController } from "../controllers/course.controller";

const router = Router();

const courseRepository = new PrismaCourseRepository();
const courseService = new CourseService(courseRepository);
const courseController = new CourseController(courseService);

router.get("/", requireAuth, courseController.getCourses);
router.post("/", requireAuth, courseController.createCourse);

export default router;
