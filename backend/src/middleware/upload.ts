
import multer from "multer";
import { validateFile, MAX_FILE_SIZE_BYTES } from "../utils/file-validation";

// Temporary in-memory storage for development; replace with streaming S3 integration.
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const result = validateFile({
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: 0,
    });

    if (!result.valid) {
      callback(new Error(result.message));
      return;
    }

    callback(null, true);
  },
});

export default upload;
