import { describe, expect, it } from "vitest";
import { validateDeadlineFilters } from "../src/validators/deadline.validator";

describe("Deadline filter validation", () => {
  const courseId = "550e8400-e29b-41d4-a716-446655440000";

  it("accepts a valid course ID", () => {
    const result = validateDeadlineFilters({ courseId });

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.value.courseId).toBe(courseId);
    }
  });

  it("accepts a valid date range", () => {
    const result = validateDeadlineFilters({
      from: "2026-11-01",
      to: "2026-11-30",
    });

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.value.from?.toISOString()).toBe(
        "2026-11-01T00:00:00.000Z"
      );
      expect(result.value.to?.toISOString()).toBe(
        "2026-11-30T23:59:59.999Z"
      );
    }
  });

  it("accepts course and date filters together", () => {
    const result = validateDeadlineFilters({
      courseId,
      from: "2026-11-01",
      to: "2026-11-30",
    });

    expect(result.ok).toBe(true);
  });

  it("rejects an invalid course ID", () => {
    const result = validateDeadlineFilters({
      courseId: "invalid-id",
    });

    expect(result.ok).toBe(false);
  });

  it("rejects an invalid calendar date", () => {
    const result = validateDeadlineFilters({
      from: "2026-02-30",
    });

    expect(result.ok).toBe(false);
  });

  it("rejects a date range where from is after to", () => {
    const result = validateDeadlineFilters({
      from: "2026-11-30",
      to: "2026-11-01",
    });

    expect(result.ok).toBe(false);
  });

  it("accepts empty filters to clear all filters", () => {
    const result = validateDeadlineFilters({});

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.value).toEqual({});
    }
  });
});
