
import { Router } from "express";
import { getFilesController } from "../controllers/file.controller";
import { uploadFileController } from "../controllers/file-upload.controller";
import { authenticate } from "../middleware/auth.middleware";
import upload from "../middleware/upload";
import { downloadFileController } from "../controllers/file-download.controller";


const router = Router();

router.use(authenticate);

router.get("/", getFilesController);
router.post("/upload", upload.single("file"), uploadFileController);
router.get("/download/:id", downloadFileController);

export default router;
