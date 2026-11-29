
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

export interface ValidatedUpdateDeadlineInput {
  title: string;
  course_id: string | null;
  due_at: Date;
}

export interface ValidatedToggleCompleteInput {
  completed?: boolean;
}

export interface ValidatedDeadlineFilters {
  courseId?: string;
  from?: Date;
  to?: Date;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

function parseValidatedDateTime(
  dueDateRaw: unknown,
  dueTimeRaw: unknown,
  dueAtRaw: unknown
): ValidationResult<Date> {
  if (typeof dueDateRaw !== "string" || dueDateRaw.trim() === "") {
    return { ok: false, message: "Due date is required." };
  }

  if (typeof dueTimeRaw !== "string" || dueTimeRaw.trim() === "") {
    return { ok: false, message: "Due time is required." };
  }

  const dueDate = dueDateRaw.trim();
  const dueTime = dueTimeRaw.trim();

  if (!DATE_REGEX.test(dueDate)) {
    return { ok: false, message: "Due date must be a valid YYYY-MM-DD date." };
  }

  if (!TIME_REGEX.test(dueTime)) {
    return { ok: false, message: "Due time must be a valid HH:MM time." };
  }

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

  let parsedDueAt: Date;
  if (typeof dueAtRaw === "string" && dueAtRaw.trim() !== "") {
    parsedDueAt = new Date(dueAtRaw.trim());
  } else {
    const normalizedTime = dueTime.length === 5 ? `${dueTime}:00` : dueTime;
    parsedDueAt = new Date(`${dueDate}T${normalizedTime}Z`);
  }

  if (Number.isNaN(parsedDueAt.getTime())) {
    return { ok: false, message: "Invalid due date or time." };
  }

  return { ok: true, value: parsedDueAt };
}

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

  const parsedDateTime = parseValidatedDateTime(
    payload.dueDate,
    payload.dueTime,
    payload.dueAt
  );
  if (!parsedDateTime.ok) {
    return parsedDateTime;
  }

  return {
    ok: true,
    value: {
      title: trimmedTitle,
      course_id: courseId,
      due_at: parsedDateTime.value,
    },
  };
}

export function validateUpdateDeadlineInput(
  body: unknown
): ValidationResult<ValidatedUpdateDeadlineInput> {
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

  let courseId: string | null = null;
  if (
    payload.course_id !== undefined &&
    payload.course_id !== null &&
    payload.course_id !== ""
  ) {
    if (
      typeof payload.course_id !== "string" ||
      !UUID_REGEX.test(payload.course_id.trim())
    ) {
      return { ok: false, message: "Invalid course_id format." };
    }
    courseId = payload.course_id.trim();
  }

  const parsedDateTime = parseValidatedDateTime(
    payload.dueDate,
    payload.dueTime,
    payload.dueAt
  );
  if (!parsedDateTime.ok) {
    return parsedDateTime;
  }

  return {
    ok: true,
    value: {
      title: trimmedTitle,
      course_id: courseId,
      due_at: parsedDateTime.value,
    },
  };
}

export function validateToggleCompleteInput(
  body: unknown
): ValidationResult<ValidatedToggleCompleteInput> {
  if (body === undefined || body === null || body === "") {
    return { ok: true, value: {} };
  }

  if (typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "Request body must be a JSON object." };
  }

  const payload = body as Record<string, unknown>;
  if (payload.completed === undefined) {
    return { ok: true, value: {} };
  }

  if (typeof payload.completed !== "boolean") {
    return { ok: false, message: "Field 'completed' must be a boolean." };
  }

  return {
    ok: true,
    value: { completed: payload.completed },
  };
}

function parseFilterDate(
  value: unknown,
  fieldName: string,
  endOfDay: boolean
): ValidationResult<Date> {
  if (typeof value !== "string" || !DATE_REGEX.test(value)) {
    return {
      ok: false,
      message: `${fieldName} must use YYYY-MM-DD format.`,
    };
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return {
      ok: false,
      message: `${fieldName} must be a valid calendar date.`,
    };
  }

  if (endOfDay) {
    date.setUTCHours(23, 59, 59, 999);
  }

  return { ok: true, value: date };
}

export function validateDeadlineFilters(
  query: unknown
): ValidationResult<ValidatedDeadlineFilters> {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    return { ok: false, message: "Invalid query parameters." };
  }

  const params = query as Record<string, unknown>;
  const filters: ValidatedDeadlineFilters = {};

  if (params.courseId !== undefined) {
    if (!isValidUuid(params.courseId)) {
      return { ok: false, message: "Invalid courseId format." };
    }
    filters.courseId = params.courseId.trim();
  }

  if (params.from !== undefined) {
    const parsed = parseFilterDate(params.from, "from", false);
    if (!parsed.ok) return parsed;
    filters.from = parsed.value;
  }

  if (params.to !== undefined) {
    const parsed = parseFilterDate(params.to, "to", true);
    if (!parsed.ok) return parsed;
    filters.to = parsed.value;
  }

  if (
    typeof params.from === "string" &&
    typeof params.to === "string" &&
    params.from > params.to
  ) {
    return {
      ok: false,
      message: "'from' date cannot be later than 'to' date.",
    };
  }

  return { ok: true, value: filters };
}
