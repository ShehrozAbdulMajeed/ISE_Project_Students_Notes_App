
const API_BASE_URL = "http://localhost:5000/api/files";

export async function uploadFile(
  file: File,
  folderId?: string
) {
  const formData = new FormData();
  formData.append("file", file);

  if (folderId) {
    formData.append("folderId", folderId);
  }

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Upload failed.");
  }

  return result.data;
}

export async function downloadFile(fileId: string, fileName: string) {
  const response = await fetch(
    `${API_BASE_URL}/download/${encodeURIComponent(fileId)}`,
    { credentials: "include" }
  );

  if (!response.ok) {
    throw new Error("Download failed.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export async function moveFile(fileId: string, folderId: string | null) {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(fileId)}/move`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folderId }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Could not move file.");
  }

  return result.data;
}