
import { Router } from "express";
import {
  createFolderController,
  getFoldersController,
} from "../controllers/folder.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);

router.post("/", createFolderController);
router.get("/", getFoldersController);

export default router;
