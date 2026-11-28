export const MAX_DEADLINE_TITLE_LENGTH = 255;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

export interface ValidatedCreateDeadlineInput {
  title: string;
  course_id: string;
  due_at: Date;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

export function validateCreateDeadlineInput(
  body: unknown
): ValidationResult<ValidatedCreateDeadlineInput> {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "Request body is required." };
  }

  const payload = body as Record<string, unknown>;

  if (typeof payload.title !== "string") {
    return { ok: false, message: "Title is required." };
  }

  const trimmedTitle = payload.title.trim();
  if (trimmedTitle.length === 0) {
    return { ok: false, message: "Title cannot be empty or whitespace only." };
  }

  if (trimmedTitle.length > MAX_DEADLINE_TITLE_LENGTH) {
    return {
      ok: false,
      message: `Title must be at most ${MAX_DEADLINE_TITLE_LENGTH} characters.`,
    };
  }

  if (typeof payload.course_id !== "string" || payload.course_id.trim() === "") {
    return { ok: false, message: "Course is required." };
  }

  const courseId = payload.course_id.trim();
  if (!UUID_REGEX.test(courseId)) {
    return { ok: false, message: "Invalid course_id format." };
  }

  if (typeof payload.dueDate !== "string" || payload.dueDate.trim() === "") {
    return { ok: false, message: "Due date is required." };
  }

  if (typeof payload.dueTime !== "string" || payload.dueTime.trim() === "") {
    return { ok: false, message: "Due time is required." };
  }

  const dueDate = payload.dueDate.trim();
  const dueTime = payload.dueTime.trim();

  if (!DATE_REGEX.test(dueDate)) {
    return { ok: false, message: "Due date must be a valid YYYY-MM-DD date." };
  }

  if (!TIME_REGEX.test(dueTime)) {
    return { ok: false, message: "Due time must be a valid HH:MM time." };
  }

  // Verify calendar date validity (e.g., reject 2026-02-30)
  const [yearStr, monthStr, dayStr] = dueDate.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const checkDate = new Date(Date.UTC(year, month - 1, day));
  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() !== month - 1 ||
    checkDate.getUTCDate() !== day
  ) {
    return { ok: false, message: "Due date is not a valid calendar date." };
  }

  // Normalize to UTC timestamp (accepts optional client ISO dueAt if provided, otherwise YYYY-MM-DDTHH:MM:00Z)
  let parsedDueAt: Date;
  if (typeof payload.dueAt === "string" && payload.dueAt.trim() !== "") {
    parsedDueAt = new Date(payload.dueAt.trim());
  } else {
    const normalizedTime = dueTime.length === 5 ? `${dueTime}:00` : dueTime;
    parsedDueAt = new Date(`${dueDate}T${normalizedTime}Z`);
  }

  if (Number.isNaN(parsedDueAt.getTime())) {
    return { ok: false, message: "Invalid due date or time." };
  }

  return {
    ok: true,
    value: {
      title: trimmedTitle,
      course_id: courseId,
      due_at: parsedDueAt,
    },
  };
}
