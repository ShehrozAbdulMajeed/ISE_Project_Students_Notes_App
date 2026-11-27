export type DeadlineSource = "MANUAL" | "CLASSROOM";

export interface DeadlineItem {
  id: string;
  title: string;
  courseId: string | null;
  courseName: string;
  dueAt: string | null;
  source: DeadlineSource;
  completed: boolean;
  completedAt: string | null;
}
