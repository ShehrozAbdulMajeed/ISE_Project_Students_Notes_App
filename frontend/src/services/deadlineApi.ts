
import type {
  CourseItem,
  CreateDeadlinePayload,
  DeadlineItem,
  UpdateDeadlinePayload,
} from "../types/deadline";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const requestHeaders = {
  "Content-Type": "application/json",
};

async function handleResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error("Unauthorized: Please log in again.");
  }

  if (!response.ok) {
    throw new Error(
      payload.message || `Request failed (${response.status})`
    );
  }

  return payload.data as T;
}

export async function fetchDeadlines(_userId: string): Promise<DeadlineItem[]> {
  const response = await fetch(`${API_BASE_URL}/deadlines`, {
    method: "GET",
    credentials: "include",
    headers: requestHeaders,
  });

  return (await handleResponse<DeadlineItem[]>(response)) ?? [];
}

export async function createDeadline(
  _userId: string,
  input: CreateDeadlinePayload
): Promise<DeadlineItem> {
  const response = await fetch(`${API_BASE_URL}/deadlines`, {
    method: "POST",
    credentials: "include",
    headers: requestHeaders,
    body: JSON.stringify(input),
  });

  return handleResponse<DeadlineItem>(response);
}

export async function updateDeadline(
  _userId: string,
  deadlineId: string,
  input: UpdateDeadlinePayload
): Promise<DeadlineItem> {
  const response = await fetch(`${API_BASE_URL}/deadlines/${deadlineId}`, {
    method: "PATCH",
    credentials: "include",
    headers: requestHeaders,
    body: JSON.stringify(input),
  });

  return handleResponse<DeadlineItem>(response);
}

export async function fetchCourses(_userId: string): Promise<CourseItem[]> {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    method: "GET",
    credentials: "include",
    headers: requestHeaders,
  });

  return (await handleResponse<CourseItem[]>(response)) ?? [];
}

export async function createCourse(
  _userId: string,
  name: string
): Promise<CourseItem> {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    method: "POST",
    credentials: "include",
    headers: requestHeaders,
    body: JSON.stringify({ name }),
  });

  return handleResponse<CourseItem>(response);
}

export async function toggleDeadlineComplete(
  _userId: string,
  deadlineId: string,
  completed?: boolean
): Promise<DeadlineItem> {
  const response = await fetch(
    `${API_BASE_URL}/deadlines/${deadlineId}/complete`,
    {
      method: "PATCH",
      credentials: "include",
      headers: requestHeaders,
      body: JSON.stringify(
        completed !== undefined ? { completed } : {}
      ),
    }
  );

  return handleResponse<DeadlineItem>(response);
}

export async function deleteDeadline(
  _userId: string,
  deadlineId: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/deadlines/${deadlineId}`, {
    method: "DELETE",
    credentials: "include",
  });

  await handleResponse<unknown>(response);
}
