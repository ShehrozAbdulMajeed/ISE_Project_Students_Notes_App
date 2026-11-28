export const MAX_COURSE_NAME_LENGTH = 150;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

export function validateCreateCourseInput(
  body: unknown
): ValidationResult<{ name: string }> {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "Request body is required." };
  }

  const payload = body as Record<string, unknown>;
  if (typeof payload.name !== "string") {
    return { ok: false, message: "Course name is required." };
  }

  const trimmed = payload.name.trim();
  if (trimmed.length === 0) {
    return { ok: false, message: "Course name cannot be empty." };
  }

  if (trimmed.length > MAX_COURSE_NAME_LENGTH) {
    return {
      ok: false,
      message: `Course name must be at most ${MAX_COURSE_NAME_LENGTH} characters.`,
    };
  }

  return { ok: true, value: { name: trimmed } };
}
