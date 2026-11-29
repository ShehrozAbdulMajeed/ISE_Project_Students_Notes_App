export type DeadlineSourceType = "MANUAL" | "CLASSROOM";

export interface DeadlineRecord {
  id: string;
  user_id: string;
  course_id: string | null;
  course_name: string | null;
  title: string;
  due_at: Date | null;
  source: DeadlineSourceType;
  classroom_id: string | null;
  completed: boolean;
  completed_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface DeadlineViewDTO {
  id: string;
  title: string;
  courseId: string | null;
  courseName: string;
  dueAt: string | null;
  source: DeadlineSourceType;
  completed: boolean;
  completedAt: string | null;
}

export function sortDeadlinesChronologically(
  deadlines: DeadlineRecord[]
): DeadlineRecord[] {
  return [...deadlines].sort((a, b) => {
    if (a.due_at === null && b.due_at === null) {
      return a.created_at.getTime() - b.created_at.getTime();
    }
    if (a.due_at === null) return 1;
    if (b.due_at === null) return -1;

    const diff = a.due_at.getTime() - b.due_at.getTime();
    if (diff !== 0) return diff;

    return a.created_at.getTime() - b.created_at.getTime();
  });
}

export function toDeadlineViewDTO(record: DeadlineRecord): DeadlineViewDTO {
  return {
    id: record.id,
    title: record.title,
    courseId: record.course_id,
    courseName: record.course_name ?? "Unassigned",
    dueAt: record.due_at ? record.due_at.toISOString() : null,
    source: record.source,
    completed: record.completed,
    completedAt: record.completed_at ? record.completed_at.toISOString() : null,
  };
}