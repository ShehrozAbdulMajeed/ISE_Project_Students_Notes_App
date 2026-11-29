import { extname } from "node:path";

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
}

interface ValidationResult {
  valid: boolean;
  message: string;
  expectedMimeType?: string;
}

export function validateFile(file: FileToValidate): ValidationResult {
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
    message: "File type is supported.",
    expectedMimeType,
  };
}