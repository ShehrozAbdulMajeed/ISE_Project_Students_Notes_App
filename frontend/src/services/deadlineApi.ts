import type {
  CourseItem,
  CreateDeadlinePayload,
  DeadlineItem,
  UpdateDeadlinePayload,
} from "../types/deadline";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export async function fetchDeadlines(userId: string): Promise<DeadlineItem[]> {
  const response = await fetch(`${API_BASE_URL}/deadlines`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-dev-user-id": userId } : {}),
    },
  });

  if (response.status === 401) {
    throw new Error("Unauthorized (401): Please select a valid logged-in user.");
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch deadlines (${response.status})`);
  }

  const payload = await response.json();
  return payload.data ?? [];
}

export async function createDeadline(
  userId: string,
  input: CreateDeadlinePayload
): Promise<DeadlineItem> {
  const response = await fetch(`${API_BASE_URL}/deadlines`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-dev-user-id": userId } : {}),
    },
    body: JSON.stringify(input),
  });

  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error("Unauthorized (401): Please select a valid logged-in user.");
  }

  if (!response.ok) {
    throw new Error(
      payload.message || `Failed to create deadline (${response.status})`
    );
  }

  return payload.data;
}

export async function updateDeadline(
  userId: string,
  deadlineId: string,
  input: UpdateDeadlinePayload
): Promise<DeadlineItem> {
  const response = await fetch(`${API_BASE_URL}/deadlines/${deadlineId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-dev-user-id": userId } : {}),
    },
    body: JSON.stringify(input),
  });

  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error("Unauthorized (401): Please select a valid logged-in user.");
  }

  if (!response.ok) {
    throw new Error(
      payload.message || `Failed to update deadline (${response.status})`
    );
  }

  return payload.data;
}

export async function fetchCourses(userId: string): Promise<CourseItem[]> {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-dev-user-id": userId } : {}),
    },
  });

  if (response.status === 401) {
    throw new Error("Unauthorized (401): Please select a valid logged-in user.");
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch courses (${response.status})`);
  }

  const payload = await response.json();
  return payload.data ?? [];
}

export async function createCourse(
  userId: string,
  name: string
): Promise<CourseItem> {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-dev-user-id": userId } : {}),
    },
    body: JSON.stringify({ name }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      payload.message || `Failed to create course (${response.status})`
    );
  }

  return payload.data;
}
export async function toggleDeadlineComplete(
  userId: string,
  deadlineId: string,
  completed?: boolean
): Promise<DeadlineItem> {
  const response = await fetch(`${API_BASE_URL}/deadlines/${deadlineId}/complete`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-dev-user-id": userId } : {}),
    },
    body: JSON.stringify(completed !== undefined ? { completed } : {}),
  });

  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error("Unauthorized (401): Please select a valid logged-in user.");
  }

  if (!response.ok) {
    throw new Error(
      payload.message || `Failed to update completion status (${response.status})`
    );
  }

  return payload.data;
}

export async function deleteDeadline(
  userId: string,
  deadlineId: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/deadlines/${deadlineId}`, {
    method: "DELETE",
    headers: {
      ...(userId ? { "x-dev-user-id": userId } : {}),
    },
  });

  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error("Unauthorized (401): Please select a valid logged-in user.");
  }

  if (!response.ok) {
    throw new Error(
      payload.message || `Failed to delete deadline (${response.status})`
    );
  }
}
