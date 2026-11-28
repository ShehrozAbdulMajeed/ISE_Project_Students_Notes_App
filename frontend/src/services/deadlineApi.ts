import type {
  CourseItem,
  CreateDeadlinePayload,
  DeadlineItem,
  UpdateDeadlinePayload,
} from "../types/deadline";

const API_BASE_URL = `${
  (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(
    /\/$/,
    ""
  )
}/api`;

async function handleResponse(response: Response) {
  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error("Authentication required. Please log in first.");
  }

  if (!response.ok) {
    throw new Error(payload.message || `Request failed (${response.status})`);
  }

  return payload;
}

export async function fetchDeadlines(): Promise<DeadlineItem[]> {
  const response = await fetch(`${API_BASE_URL}/deadlines`, {
    method: "GET",
    credentials: "include",
  });

  const payload = await handleResponse(response);
  return payload.data;
}

export async function createDeadline(
  input: CreateDeadlinePayload
): Promise<DeadlineItem> {
  const response = await fetch(`${API_BASE_URL}/deadlines`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const payload = await handleResponse(response);
  return payload.data;
}

export async function updateDeadline(
  id: string,
  input: UpdateDeadlinePayload
): Promise<DeadlineItem> {
  const response = await fetch(
    `${API_BASE_URL}/deadlines/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    }
  );

  const payload = await handleResponse(response);
  return payload.data;
}

export async function completeDeadline(
  id: string
): Promise<DeadlineItem> {
  const response = await fetch(
    `${API_BASE_URL}/deadlines/${encodeURIComponent(id)}/complete`,
    {
      method: "PATCH",
      credentials: "include",
    }
  );

  const payload = await handleResponse(response);
  return payload.data;
}

export async function deleteDeadline(id: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/deadlines/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );

  await handleResponse(response);
}

export async function fetchCourses(): Promise<CourseItem[]> {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    method: "GET",
    credentials: "include",
  });

  const payload = await handleResponse(response);
  return payload.data;
}

export async function createCourse(name: string): Promise<CourseItem> {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });

  const payload = await handleResponse(response);
  return payload.data;
}