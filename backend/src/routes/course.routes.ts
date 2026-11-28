
import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { PrismaCourseRepository } from "../repositories/course.repository";
import { CourseService } from "../services/course.service";
import { CourseController } from "../controllers/course.controller";

const router = Router();

const courseRepository = new PrismaCourseRepository();
const courseService = new CourseService(courseRepository);
const courseController = new CourseController(courseService);

router.get("/", authenticate, courseController.getCourses);
router.post("/", authenticate, courseController.createCourse);

export default router;
