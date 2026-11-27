import type { DeadlineItem } from "../types/deadline";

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
