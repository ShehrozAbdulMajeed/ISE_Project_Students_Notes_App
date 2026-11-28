import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { PrismaDeadlineRepository } from "../repositories/deadline.repository";
import { DeadlineService } from "../services/deadline.service";
import { DeadlineController } from "../controllers/deadline.controller";

const router = Router();

const deadlineRepository = new PrismaDeadlineRepository();
const deadlineService = new DeadlineService(deadlineRepository);
const deadlineController = new DeadlineController(deadlineService);

router.get("/", authenticate, deadlineController.getDeadlines);
router.post("/", authenticate, deadlineController.createDeadline);
router.patch("/:id", authenticate, deadlineController.updateDeadline);
router.patch("/:id/complete", authenticate, deadlineController.completeDeadline);
router.delete("/:id", authenticate, deadlineController.deleteDeadline);

export default router;