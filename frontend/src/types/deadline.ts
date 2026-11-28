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

export interface CourseItem {
  id: string;
  name: string;
  classroomId: string | null;
}

export interface CreateDeadlinePayload {
  title: string;
  course_id: string;
  dueDate: string;
  dueTime: string;
  dueAt?: string;
}

export interface UpdateDeadlinePayload {
  title: string;
  course_id: string | null;
  dueDate: string;
  dueTime: string;
  dueAt?: string;
}