
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export async function createFolder(
  name: string,
  keyword?: string,
  parentId?: string
) {
  const response = await fetch(`${API_BASE_URL}/folders`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name,
      keyword: keyword?.trim() || undefined,
      parentId: parentId || undefined,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Folder creation failed.");
  }

  return result.data;
}
