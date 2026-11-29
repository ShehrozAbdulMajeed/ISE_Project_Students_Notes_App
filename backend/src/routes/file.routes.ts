
import { Router } from "express";
import { getFilesController } from "../controllers/file.controller";
import { uploadFileController } from "../controllers/file-upload.controller";
import { authenticate } from "../middleware/auth.middleware";
import upload from "../middleware/upload";
import { downloadFileController } from "../controllers/file-download.controller";
import { getStorageOverviewController } from "../controllers/storage.controller";
import {
  moveFileToTrashController,
  getTrashController,
  restoreFileController,
  permanentlyDeleteFileController,
} from "../controllers/file-trash.controller";

import { moveFileController } from "../controllers/file-move.controller";



const router = Router();

router.use(authenticate);
router.get("/trash", getTrashController);
router.post("/:id/restore", restoreFileController);
router.delete("/trash/:id", permanentlyDeleteFileController);
router.delete("/:id", moveFileToTrashController);
router.get("/storage", getStorageOverviewController);

router.get("/", getFilesController);
router.patch("/:id/move", moveFileController);
router.post("/upload", upload.single("file"), uploadFileController);
router.get("/download/:id", downloadFileController);

export default router;
