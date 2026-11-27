
import { Router } from "express";
import multer from "multer";
import upload from "../middleware/upload";

const router = Router();

router.post("/upload", (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({
          success: false,
          message: "File exceeds the maximum upload size of 500 MB.",
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    if (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next();
  });
}, (req, res) => {
  if (!req.file) {
    res.status(400).json({
      success: false,
      message: "Please select a file to upload.",
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: "File received and validated successfully.",
    file: {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
    },
  });
});

export default router;
