
import { describe, expect, it } from "vitest";
import { validateFile } from "../src/utils/file-validation";

describe("File validation", () => {
  const validFiles = [
    ["notes.pdf", "application/pdf"],
    [
      "document.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    ["notes.txt", "text/plain"],
    [
      "slides.pptx",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
    ["photo.jpg", "image/jpeg"],
    ["photo.jpeg", "image/jpeg"],
    ["image.png", "image/png"],
  ];

  it.each(validFiles)(
    "accepts supported file %s",
    (originalname, mimetype) => {
      const result = validateFile({
        originalname: String(originalname),
        mimetype: String(mimetype),
      });

      expect(result.valid).toBe(true);
    }
  );

  it("accepts uppercase file extensions", () => {
    expect(
      validateFile({
        originalname: "NOTES.PDF",
        mimetype: "application/pdf",
      }).valid
    ).toBe(true);
  });

  it("rejects unsupported extensions", () => {
    const result = validateFile({
      originalname: "program.exe",
      mimetype: "application/octet-stream",
    });

    expect(result.valid).toBe(false);
    expect(result.message).toBe("File type is not supported.");
  });

  it("rejects mismatched MIME types", () => {
    const result = validateFile({
      originalname: "notes.pdf",
      mimetype: "image/png",
    });

    expect(result.valid).toBe(false);
    expect(result.message).toBe(
      "File content type does not match its extension."
    );
  });

  it("rejects files without an extension", () => {
    expect(
      validateFile({
        originalname: "notes",
        mimetype: "text/plain",
      }).valid
    ).toBe(false);
  });
});
