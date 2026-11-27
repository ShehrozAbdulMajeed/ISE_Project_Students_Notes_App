
import { extname } from "node:path";

export const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024;

const ALLOWED_FILE_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

interface FileToValidate {
  originalname: string;
  mimetype: string;
  size: number;
}

interface ValidationResult {
  valid: boolean;
  message: string;
}

export function validateFile(file: FileToValidate): ValidationResult {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      message: "File exceeds the maximum upload size of 500 MB.",
    };
  }

  const extension = extname(file.originalname).toLowerCase();
  const expectedMimeType = ALLOWED_FILE_TYPES[extension];

  if (!expectedMimeType) {
    return {
      valid: false,
      message: "File type is not supported.",
    };
  }

  if (file.mimetype.toLowerCase() !== expectedMimeType) {
    return {
      valid: false,
      message: "File content type does not match its extension.",
    };
  }

  return {
    valid: true,
    message: "File is valid.",
  };
}
