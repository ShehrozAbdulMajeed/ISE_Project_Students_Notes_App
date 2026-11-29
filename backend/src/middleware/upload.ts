import multer from "multer";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { validateFile } from "../utils/file-validation";

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, tmpdir());
  },
  filename: (_req, _file, callback) => {
    callback(null, randomUUID());
  },
});

const upload = multer({
  storage,
 limits: {
  files: 1,
  fileSize: 500 * 1024 * 1024,
},
  fileFilter: (_req, file, callback) => {
    const result = validateFile({
      originalname: file.originalname,
      mimetype: file.mimetype,
    });

    if (!result.valid) {
      callback(new Error(result.message));
      return;
    }

    callback(null, true);
  },
});

export default upload;