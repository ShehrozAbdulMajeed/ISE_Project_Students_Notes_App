import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { PrismaDeadlineRepository } from "../repositories/deadline.repository";
import { DeadlineService } from "../services/deadline.service";
import { DeadlineController } from "../controllers/deadline.controller";

const router = Router();

const deadlineRepository = new PrismaDeadlineRepository();
const deadlineService = new DeadlineService(deadlineRepository);
const deadlineController = new DeadlineController(deadlineService);

router.get("/", requireAuth, deadlineController.getDeadlines);
router.post("/", requireAuth, deadlineController.createDeadline);
router.patch("/:id", requireAuth, deadlineController.updateDeadline);
router.patch("/:id/complete", requireAuth, deadlineController.toggleComplete);
router.delete("/:id", requireAuth, deadlineController.deleteDeadline);

export default router;