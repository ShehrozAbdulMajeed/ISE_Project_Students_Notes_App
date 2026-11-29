
import { open } from "node:fs/promises";
import { validateFile } from "./file-validation";

const EXPECTED_SIGNATURES: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".png": ["image/png"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
};

export async function validateFileContent(
  filePath: string,
  originalName: string,
  mimeType: string
): Promise<boolean> {
  const basicValidation = validateFile({
    originalname: originalName,
    mimetype: mimeType,
  });

  if (!basicValidation.valid) {
    return false;
  }

  const extension = originalName
    .substring(originalName.lastIndexOf("."))
    .toLowerCase();

  const expectedSignatures = EXPECTED_SIGNATURES[extension];

  if (expectedSignatures) {
   const { fileTypeFromFile } = await import("file-type");
const detected = await fileTypeFromFile(filePath);

    return (
      detected !== undefined &&
      expectedSignatures.includes(detected.mime)
    );
  }

  if (extension === ".docx" || extension === ".pptx") {
    const handle = await open(filePath, "r");

    try {
      const header = Buffer.alloc(4);
      const { bytesRead } = await handle.read(header, 0, 4, 0);

      return (
        bytesRead === 4 &&
        header[0] === 0x50 &&
        header[1] === 0x4b &&
        header[2] === 0x03 &&
        header[3] === 0x04
      );
    } finally {
      await handle.close();
    }
  }

  if (extension === ".txt") {
    const handle = await open(filePath, "r");

    try {
      const sample = Buffer.alloc(8192);
      const { bytesRead } = await handle.read(sample, 0, sample.length, 0);

      // Reject binary control characters while allowing common whitespace.
      for (const byte of sample.subarray(0, bytesRead)) {
        if (
          (byte < 0x20 && byte !== 0x09 && byte !== 0x0a && byte !== 0x0d) ||
          byte === 0x00
        ) {
          return false;
        }
      }

      return true;
    } finally {
      await handle.close();
    }
  }

  return false;
}