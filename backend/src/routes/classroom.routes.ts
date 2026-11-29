import { Router } from "express";
import {
  connectClassroom,
  classroomCallback,
  getClassroomStatus,
  disconnectClassroom,
  importAssignments,
} from "../controllers/classroom.controller";
import { authenticate } from "../middleware/auth.middleware";


const router = Router();

// Start OAuth: app user must be authenticated.
router.get("/connect", authenticate, connectClassroom);

// Google redirects here after authorization.
// Authentication is also required to bind the callback to the app user.
router.get("/callback", classroomCallback);
router.get("/status", authenticate, getClassroomStatus);
router.delete("/disconnect", authenticate, disconnectClassroom);
router.post("/import", authenticate, importAssignments);

export default router;