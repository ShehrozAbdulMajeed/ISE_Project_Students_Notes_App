
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findManyMock } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
}));

vi.mock("../src/config/database", () => ({
  default: {
    deadline: {
      findMany: findManyMock,
    },
  },
}));

import { PrismaDeadlineRepository } from "../src/repositories/deadline.repository";

describe("PrismaDeadlineRepository.findAllByUserId", () => {
  let repository: PrismaDeadlineRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    findManyMock.mockResolvedValue([]);
    repository = new PrismaDeadlineRepository();
  });

  it("returns only the logged-in user's deadlines", async () => {
    await repository.findAllByUserId("user-123");

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          user_id: "user-123",
        },
      })
    );
  });

  it("filters deadlines by course ID", async () => {
    await repository.findAllByUserId("user-123", {
      courseId: "course-456",
    });

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          user_id: "user-123",
          course_id: "course-456",
        },
      })
    );
  });

  it("filters deadlines from the given date", async () => {
    const from = new Date("2026-12-01T00:00:00.000Z");

    await repository.findAllByUserId("user-123", { from });

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          user_id: "user-123",
          due_at: {
            gte: from,
          },
        },
      })
    );
  });

  it("filters deadlines up to the given date", async () => {
    const to = new Date("2026-12-05T23:59:59.999Z");

    await repository.findAllByUserId("user-123", { to });

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          user_id: "user-123",
          due_at: {
            lte: to,
          },
        },
      })
    );
  });

  it("combines course ID and date range filters", async () => {
    const from = new Date("2026-12-01T00:00:00.000Z");
    const to = new Date("2026-12-05T23:59:59.999Z");

    await repository.findAllByUserId("user-123", {
      courseId: "course-456",
      from,
      to,
    });

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          user_id: "user-123",
          course_id: "course-456",
          due_at: {
            gte: from,
            lte: to,
          },
        },
      })
    );
  });

  it("does not apply a due-date condition when filters are empty", async () => {
    await repository.findAllByUserId("user-123", {});

    const query = findManyMock.mock.calls[0][0];

    expect(query.where).toEqual({
      user_id: "user-123",
    });
    expect(query.where).not.toHaveProperty("due_at");
  });

  it("includes course names and sorts deadlines chronologically", async () => {
    await repository.findAllByUserId("user-123");

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        include: {
          course: {
            select: {
              name: true,
            },
          },
        },
        orderBy: [
          { due_at: { sort: "asc", nulls: "last" } },
          { created_at: "asc" },
        ],
      })
    );
  });

  it("maps database rows into deadline records with course names", async () => {
    const dueAt = new Date("2026-12-01T09:00:00.000Z");
    const createdAt = new Date("2026-11-28T10:00:00.000Z");
    const updatedAt = new Date("2026-11-28T11:00:00.000Z");

    findManyMock.mockResolvedValue([
      {
        id: "deadline-123",
        user_id: "user-123",
        course_id: "course-456",
        course: { name: "Software Engineering" },
        title: "Project Submission",
        due_at: dueAt,
        source: "MANUAL",
        classroom_id: null,
        completed: false,
        completed_at: null,
        created_at: createdAt,
        updated_at: updatedAt,
      },
    ]);

    const result = await repository.findAllByUserId("user-123");

    expect(result).toEqual([
      {
        id: "deadline-123",
        user_id: "user-123",
        course_id: "course-456",
        course_name: "Software Engineering",
        title: "Project Submission",
        due_at: dueAt,
        source: "MANUAL",
        classroom_id: null,
        completed: false,
        completed_at: null,
        created_at: createdAt,
        updated_at: updatedAt,
      },
    ]);
  });

  it("uses null as the course name when a deadline has no course", async () => {
    findManyMock.mockResolvedValue([
      {
        id: "deadline-789",
        user_id: "user-123",
        course_id: null,
        course: null,
        title: "Unassigned Deadline",
        due_at: null,
        source: "MANUAL",
        classroom_id: null,
        completed: false,
        completed_at: null,
        created_at: new Date("2026-11-28T10:00:00.000Z"),
        updated_at: new Date("2026-11-28T10:00:00.000Z"),
      },
    ]);

    const result = await repository.findAllByUserId("user-123");

    expect(result[0].course_name).toBeNull();
    expect(result[0].due_at).toBeNull();
  });
});
