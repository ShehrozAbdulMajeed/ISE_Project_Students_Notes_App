
import { useEffect, useState, type FormEvent } from "react";
import "./App.css";

import type { CourseItem, DeadlineItem } from "./types/deadline";
import {
  deleteDeadline,
  fetchCourses,
  fetchDeadlines,
  toggleDeadlineComplete,
} from "./services/deadlineApi";

import { DeadlineList } from "./components/DeadlineList";
import { AddDeadlineForm } from "./components/AddDeadlineForm";
import { EditDeadlineModal } from "./components/EditDeadlineModal";
import { uploadFile, downloadFile, moveFile } from "./services/fileApi";
import { createFolder } from "./services/folderApi";
import { subscribeToPushNotifications } from "./services/pushNotifications";


const API =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

type Folder = {
  id: string;
  name: string;
  keyword: string | null;
  parentId: string | null;
};

type FileItem = {
  id: string;
  originalName: string;
  mimeType: string;
  size: string;
  folderId: string | null;
  createdAt: string;
};

type TrashFile = {
  id: string;
  originalName: string;
  mimeType: string;
  size: string;
  deletedAt: string;
  purgeAt: string;
};


type StorageOverview = {
  quotaBytes: string;
  usedBytes: string;
  reservedBytes: string;
  availableBytes: string;
  warning: boolean;
};


type User = {
  id: string;
  email: string;
};

function App() {
  const [user, setUser] = useState<User | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);

  const [folders, setFolders] = useState<Folder[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [folderPath, setFolderPath] = useState<Folder[]>([]);

const [trashFiles, setTrashFiles] = useState<TrashFile[]>([]);
const [showTrash, setShowTrash] = useState(false);
const [trashLoading, setTrashLoading] = useState(false);


  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState("");

  const [courseId, setCourseId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [storageOverview, setStorageOverview] =
  useState<StorageOverview | null>(null);

const [selectedFile, setSelectedFile] = useState<File | null>(null);
const [uploading, setUploading] = useState(false);

const [folderName, setFolderName] = useState("");
const [folderKeyword, setFolderKeyword] = useState("");
const [creatingFolder, setCreatingFolder] = useState(false);


  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "error"
  );

  const [error, setError] = useState<string | null>(null);
  const [editingDeadline, setEditingDeadline] =
    useState<DeadlineItem | null>(null);

  const [togglingIds, setTogglingIds] = useState<
    Record<string, boolean>
  >({});
  const [deletingIds, setDeletingIds] = useState<
    Record<string, boolean>
  >({});

  async function request(path: string, options: RequestInit = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.message || "The request failed.");
    }

    return result;
  }

 
async function handleEnableNotifications() {
  try {
    await subscribeToPushNotifications(API);
    setMessageType("success");
    setMessage("Browser notifications enabled successfully!");
  } catch (err) {
    setMessageType("error");
    setMessage(
      err instanceof Error
        ? err.message
        : "Could not enable notifications."
    );
  }
}



  async function loadDeadlines(filters?: {
    courseId?: string;
    from?: string;
    to?: string;
  }) {
    if (!user) return;

    if (!filters || (!filters.courseId && !filters.from && !filters.to)) {
      const items = await fetchDeadlines(user.id);
      setDeadlines(items);
      return;
    }

    const params = new URLSearchParams();

    if (filters.courseId) params.set("courseId", filters.courseId);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);

    const result = await request(`/deadlines?${params.toString()}`);
    setDeadlines(result.data ?? []);
  }

  async function loadDashboard() {
    if (!user) return;

    setError(null);

    try {
      const [courseItems, deadlineItems] = await Promise.all([
        fetchCourses(user.id),
        fetchDeadlines(user.id),
      ]);

      setCourses(courseItems);
      setDeadlines(deadlineItems);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your dashboard."
      );
    }
  }

async function loadStorageOverview() {
  try {
    const result = await request("/files/storage");
    setStorageOverview(result.data);
  } catch (err) {
    console.error("Could not load storage overview:", err);
  }
}


async function loadTrash() {
  setTrashLoading(true);

  try {
    const result = await request("/files/trash");
    setTrashFiles(result.data ?? []);
  } catch (err) {
    setWorkspaceError(
      err instanceof Error ? err.message : "Could not load Trash."
    );
  } finally {
    setTrashLoading(false);
  }
}

async function handleRestoreFile(fileId: string) {
  try {
    await request(`/files/${fileId}/restore`, {
      method: "POST",
    });

    await Promise.all([
      loadTrash(),
      loadWorkspace(folderPath[folderPath.length - 1]?.id),
      loadStorageOverview(),
    ]);
  } catch (err) {
    setWorkspaceError(
      err instanceof Error ? err.message : "Could not restore file."
    );
  }
}

async function handlePermanentDelete(fileId: string) {
  const confirmed = window.confirm(
    "Permanently delete this file? This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    await request(`/files/trash/${fileId}`, {
      method: "DELETE",
    });

    await Promise.all([
      loadTrash(),
      loadWorkspace(folderPath[folderPath.length - 1]?.id),
      loadStorageOverview(),
    ]);
  } catch (err) {
    setWorkspaceError(
      err instanceof Error ? err.message : "Could not permanently delete file."
    );
  }
}




 async function loadWorkspace(folderId?: string, search = "") {
  setWorkspaceLoading(true);
  setWorkspaceError("");

  try {
    const folderParams = new URLSearchParams();
    const fileParams = new URLSearchParams();

    if (search.trim()) {
      folderParams.set("search", search.trim());
      fileParams.set("search", search.trim());
    } else if (folderId) {
      folderParams.set("parentId", folderId);
      fileParams.set("folderId", folderId);
    }

    const folderQuery = folderParams.toString();
    const fileQuery = fileParams.toString();

    const [folderResult, fileResult] = await Promise.all([
      request(`/folders${folderQuery ? `?${folderQuery}` : ""}`),
      request(`/files${fileQuery ? `?${fileQuery}` : ""}`),
    ]);

    setFolders(folderResult.data ?? []);
    setFiles(fileResult.data ?? []);
  } catch (err) {
    setWorkspaceError(
      err instanceof Error
        ? err.message
        : "Could not load folders and files."
    );
  } finally {
    setWorkspaceLoading(false);
  }
}

  async function openFolder(folder: Folder) {
    const nextPath = [...folderPath, folder];
    setFolderPath(nextPath);
    await loadWorkspace(folder.id);
  }

  async function goToParentFolder() {
    const nextPath = folderPath.slice(0, -1);
    setFolderPath(nextPath);

    const parent = nextPath[nextPath.length - 1];
    await loadWorkspace(parent?.id);
  }

  async function goToRootFolder() {
    setFolderPath([]);
    await loadWorkspace();
  }

  useEffect(() => {
    async function checkSession() {
      try {
        const result = await request("/auth/me");
        setUser(result.data);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    checkSession();
  }, []);

useEffect(() => {
  if (!user) return;

  async function loadUserData() {
    await Promise.all([
      loadDashboard(),
      loadWorkspace(),
      loadStorageOverview(),
    ]);
  }

  loadUserData();
}, [user]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const result = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      setUser(result.data);
      setPassword("");
    } catch (err) {
      setMessageType("error");
      setMessage(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      await request("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      setPassword("");
      setMessageType("success");
      setMessage(
        "Account created! Check your backend terminal for the verification link. Open that link in your browser, then return here to log in."
      );
      setIsRegistering(false);
    } catch (err) {
      setMessageType("error");
      setMessage(
        err instanceof Error ? err.message : "Registration failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (from && to && from > to) {
      setMessageType("error");
      setMessage("The start date must not be after the end date.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      await loadDeadlines({
        courseId: courseId || undefined,
        from: from || undefined,
        to: to || undefined,
      });
    } catch (err) {
      setMessageType("error");
      setMessage(
        err instanceof Error ? err.message : "Could not load deadlines."
      );
    } finally {
      setBusy(false);
    }
  }

  async function clearFilters() {
    setCourseId("");
    setFrom("");
    setTo("");
    setMessage("");
    setBusy(true);

    try {
      await loadDeadlines();
    } catch (err) {
      setMessageType("error");
      setMessage(
        err instanceof Error ? err.message : "Could not load deadlines."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Logout failed."
      );
    } finally {
      setUser(null);
      setCourses([]);
      setDeadlines([]);
      setFolders([]);
      setFiles([]);
      setFolderPath([]);
      setWorkspaceError("");
      setCourseId("");
      setFrom("");
      setTo("");
      setEditingDeadline(null);
    }
  }

  function handleDeadlineCreated() {
    loadDashboard();
  }

  function handleDeadlineUpdated() {
    setEditingDeadline(null);
    loadDashboard();
  }

  function handleCourseCreated(newCourse: CourseItem) {
    setCourses((previous) =>
      [...previous, newCourse].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );
  }

  async function handleToggleComplete(target: DeadlineItem) {
    if (!user) return;

    setTogglingIds((previous) => ({
      ...previous,
      [target.id]: true,
    }));

    try {
      const updated = await toggleDeadlineComplete(
        user.id,
        target.id,
        !target.completed
      );

      setDeadlines((previous) =>
        previous.map((item) =>
          item.id === updated.id ? updated : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update completion status."
      );
    } finally {
      setTogglingIds((previous) => {
        const next = { ...previous };
        delete next[target.id];
        return next;
      });
    }
  }

  async function handleDeleteConfirm(target: DeadlineItem) {
    if (!user) return;

    setDeletingIds((previous) => ({
      ...previous,
      [target.id]: true,
    }));

    try {
      await deleteDeadline(user.id, target.id);

      setDeadlines((previous) =>
        previous.filter((item) => item.id !== target.id)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete deadline."
      );
    } finally {
      setDeletingIds((previous) => {
        const next = { ...previous };
        delete next[target.id];
        return next;
      });
    }
  }

async function handleMoveFile(fileId: string, destinationId: string) {
  try {
    await moveFile(
      fileId,
      destinationId === "__root__" ? null : destinationId
    );

    const currentFolderId = folderPath[folderPath.length - 1]?.id;
    await loadWorkspace(currentFolderId, searchTerm);
    setWorkspaceError("");
  } catch (err) {
    setWorkspaceError(
      err instanceof Error ? err.message : "Could not move file."
    );
  }
}



 async function handleFileUpload() {
  if (!selectedFile) return;

  setUploading(true);
  setWorkspaceError("");

  try {
    const currentFolderId = folderPath[folderPath.length - 1]?.id;

    await uploadFile(selectedFile, currentFolderId);
    setSelectedFile(null);
    await Promise.all([
  loadWorkspace(currentFolderId),
  loadStorageOverview(),
]);
  } catch (err) {
    setWorkspaceError(
      err instanceof Error ? err.message : "File upload failed."
    );
  } finally {
    setUploading(false);
  }
}


async function handleCreateFolder() {
  if (!folderName.trim()) {
    setWorkspaceError("Please enter a folder name.");
    return;
  }

  setCreatingFolder(true);
  setWorkspaceError("");

  try {
    const currentFolderId = folderPath[folderPath.length - 1]?.id;

    await createFolder(
      folderName.trim(),
      folderKeyword.trim() || undefined,
      currentFolderId
    );

    setFolderName("");
    setFolderKeyword("");

    await loadWorkspace(currentFolderId);
  } catch (err) {
    setWorkspaceError(
      err instanceof Error ? err.message : "Folder creation failed."
    );
  } finally {
    setCreatingFolder(false);
  }
}




  if (loading) {
    return (
      <main className="page">
        <p>Checking your session...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="page">
        <section className="login-card">
          <p className="eyebrow">STUDENT NOTES & DEADLINES</p>

          <h1>
            {isRegistering ? "Create your account" : "Welcome back"}
          </h1>

          <p className="muted">
            {isRegistering
              ? "Register to start managing your courses and deadlines."
              : "Log in to manage your courses and deadlines."}
          </p>

          <form
            onSubmit={isRegistering ? handleRegister : handleLogin}
            className="login-form"
          >
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button type="submit" disabled={busy}>
              {busy
                ? isRegistering
                  ? "Creating account..."
                  : "Logging in..."
                : isRegistering
                  ? "Create account"
                  : "Log in"}
            </button>
          </form>

          <p className="auth-toggle">
            {isRegistering
              ? "Already have an account?"
              : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsRegistering(!isRegistering);
                setMessage("");
                setPassword("");
              }}
            >
              {isRegistering ? "Log in" : "Create account"}
            </button>
          </p>

          {message && (
            <p className={`message ${messageType}`}>{message}</p>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">STUDENT NOTES & DEADLINES</p>
          <h1>My deadlines</h1>
          <p className="muted">Signed in as {user.email}</p>
        </div>

        <button className="secondary-button" onClick={handleLogout}>
          Log out
        </button>

<button
  type="button"
  className="secondary-button"
  onClick={handleEnableNotifications}
>
  Enable Notifications
</button>

      </header>

      <section className="workspace-section">
        <div className="section-heading">
          <div>
            <h2>My folders and files</h2>
            <p className="muted">
              Browse your folders and view their files.
            </p>
          </div>
        </div>

        <div className="workspace-toolbar">
          <div className="breadcrumbs">
            <button
              type="button"
              className="secondary-button"
              onClick={goToRootFolder}
              disabled={folderPath.length === 0 || workspaceLoading}
            >
              Root
            </button>

            {folderPath.map((folder, index) => (
              <span key={folder.id} className="breadcrumb-item">
                <span> / </span>
                <button
                  type="button"
                  className="breadcrumb-button"
                  disabled={workspaceLoading}
                  onClick={async () => {
                    const nextPath = folderPath.slice(0, index + 1);
                    setFolderPath(nextPath);
                    await loadWorkspace(folder.id);
                  }}
                >
                  {folder.name}
                </button>
              </span>
            ))}
          </div>

          {folderPath.length > 0 && (
            <button
              type="button"
              className="secondary-button"
              onClick={goToParentFolder}
              disabled={workspaceLoading}
            >
              Back
            </button>
          )}
        </div>


<div style={{ margin: "12px 0" }}>
  <button
    type="button"
    className="secondary-button"
    onClick={async () => {
      const next = !showTrash;
      setShowTrash(next);
      setWorkspaceError("");

      if (next) {
        await loadTrash();
      }
    }}
  >
    {showTrash ? "Back to My Files" : `View Trash (${trashFiles.length})`}
  </button>
</div>


<div className="folder-create-controls">
  <input
    type="text"
    placeholder="Search folders and files..."
    value={searchTerm}
    onChange={(event) => setSearchTerm(event.target.value)}
    onKeyDown={(event) => {
      if (event.key === "Enter") {
        loadWorkspace(undefined, searchTerm);
      }
    }}
  />

  <button
    type="button"
    onClick={() => loadWorkspace(undefined, searchTerm)}
    disabled={workspaceLoading}
  >
    Search
  </button>

  <button
    type="button"
    className="secondary-button"
    onClick={() => {
      setSearchTerm("");
      setFolderPath([]);
      loadWorkspace();
    }}
  >
    Clear
  </button>
</div>




<div className="folder-create-controls">
  <input
    type="text"
    placeholder="Folder name"
    value={folderName}
    onChange={(event) => setFolderName(event.target.value)}
    disabled={creatingFolder || workspaceLoading}
  />

  <input
    type="text"
    placeholder="Optional keyword"
    value={folderKeyword}
    onChange={(event) => setFolderKeyword(event.target.value)}
    disabled={creatingFolder || workspaceLoading}
  />

  <button
    type="button"
    onClick={handleCreateFolder}
    disabled={!folderName.trim() || creatingFolder || workspaceLoading}
  >
    {creatingFolder ? "Creating..." : "Create Folder"}
  </button>
</div>


<div className="storage-panel">
  <h3>Storage Overview</h3>

  {storageOverview ? (
    <>
      <div className="storage-details">
        <span>
          Used:{" "}
          {(Number(storageOverview.usedBytes) / (1024 * 1024)).toFixed(2)} MiB
        </span>

        <span>
          Available:{" "}
          {(Number(storageOverview.availableBytes) / (1024 * 1024)).toFixed(2)} MiB
        </span>
      </div>

      <div
        style={{
          height: "12px",
          background: "#e5e7eb",
          borderRadius: "8px",
          overflow: "hidden",
          margin: "10px 0",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${
              Math.min(
                100,
                ((Number(storageOverview.usedBytes) +
                  Number(storageOverview.reservedBytes)) /
                  Number(storageOverview.quotaBytes)) *
                  100
              )
            }%`,
            background: storageOverview.warning ? "#dc2626" : "#16a34a",
            transition: "width 0.3s",
          }}
        />
      </div>

      <p>
        Total quota: 500 MiB
      </p>

      {storageOverview.warning && (
        <p style={{ color: "#dc2626", fontWeight: "bold" }}>
          Warning: Less than 15% of your storage remains!
        </p>
      )}
    </>
  ) : (
    <p>Loading storage information...</p>
  )}
</div>


<div className="upload-controls">
  <input
    type="file"
    accept=".pdf,.docx,.txt,.pptx,.jpg,.jpeg,.png"
    onChange={(event) =>
      setSelectedFile(event.target.files?.[0] ?? null)
    }
    disabled={uploading || workspaceLoading}
  />

  <button
    type="button"
    onClick={handleFileUpload}
    disabled={!selectedFile || uploading}
  >
    {uploading ? "Uploading..." : "Upload file"}
  </button>
</div>


        {workspaceError && (
          <p className="message error">{workspaceError}</p>
        )}

       {showTrash ? (
  <>
    <h3 className="workspace-subheading">Trash</h3>

    {trashLoading ? (
      <p className="muted">Loading Trash...</p>
    ) : trashFiles.length === 0 ? (
      <div className="empty-state">
        <p>Your Trash is empty.</p>
      </div>
    ) : (
      <div className="file-list">
        {trashFiles.map((file) => {
          const expired = new Date(file.purgeAt).getTime() <= Date.now();

          return (
            <article className="file-card" key={file.id}>
              <div>
                <h3>{file.originalName}</h3>
                <p className="muted">{file.mimeType}</p>
                <p className="muted">
                  {expired
                    ? "Retention expired — awaiting permanent deletion."
                    : `Scheduled for deletion: ${new Date(file.purgeAt).toLocaleString()}`}
                </p>
              </div>

              <div className="file-details">
                <span>
                  {(Number(file.size) / 1024).toFixed(1)} KB
                </span>
              </div>

              <button
                type="button"
                className="secondary-button"
                onClick={() => handleRestoreFile(file.id)}
              >
                Restore
              </button>

              <button
                type="button"
                className="secondary-button"
                disabled={!expired}
                onClick={() => handlePermanentDelete(file.id)}
              >
                Delete permanently
              </button>
            </article>
          );
        })}
      </div>
    )}
  </>
) : workspaceLoading ? (
  <p className="muted">Loading folders and files...</p>
) : (
  <>
    <h3 className="workspace-subheading">Folders</h3>

    {folders.length === 0 ? (
      <div className="empty-state">
        <p>No folders in this location.</p>
      </div>
    ) : (
      <div className="folder-grid">
        {folders.map((folder) => (
          <button
            type="button"
            className="folder-card"
            key={folder.id}
            onClick={() => openFolder(folder)}
          >
            <span className="folder-icon">📁</span>
            <span className="folder-name">{folder.name}</span>
            <span className="folder-open">Open folder →</span>
          </button>
        ))}
      </div>
    )}

    <h3 className="workspace-subheading">Files</h3>

    {files.length === 0 ? (
      <div className="empty-state">
        <p>No files in this location.</p>
      </div>
    ) : (
      <div className="file-list">
        {files.map((file) => (
          <article className="file-card" key={file.id}>
            <div>
              <h3>📄 {file.originalName}</h3>
              <p className="muted">{file.mimeType}</p>
            </div>

            <div className="file-details">
              <span>
                {(Number(file.size) / 1024).toFixed(1)} KB
              </span>
              <span>
                {new Date(file.createdAt).toLocaleDateString()}
              </span>
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={async () => {
                try {
                  await downloadFile(file.id, file.originalName);
                } catch (err) {
                  setWorkspaceError(
                    err instanceof Error ? err.message : "Download failed."
                  );
                }
              }}
            >
              Download
            </button>


<select
  defaultValue=""
  className="secondary-button"
  onChange={(event) => {
    if (event.target.value !== "") {
      handleMoveFile(file.id, event.target.value);
    }
  }}
>
  <option value="" disabled>
    Move to...
  </option>
  <option value="__root__">Root folder</option>
  {folders
    .filter((folder) => folder.id !== file.folderId)
    .map((folder) => (
      <option key={folder.id} value={folder.id}>
        {folder.name}
      </option>
    ))}
</select>







            <button
  type="button"
  className="secondary-button"
  onClick={async () => {
    const confirmed = window.confirm(
      `Move "${file.originalName}" to Trash?`
    );

    if (!confirmed) return;

    try {
      await request(`/files/${file.id}`, {
        method: "DELETE",
      });

      await Promise.all([
        loadWorkspace(folderPath[folderPath.length - 1]?.id),
        loadTrash(),
      ]);
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : "Could not delete file."
      );
    }
  }}
>
  Delete
</button>
          </article>
        ))}
      </div>
    )}
  </>
)}
      </section>

      <section className="filter-card">
        <div className="section-heading">
          <div>
            <h2>Filter deadlines</h2>
            <p className="muted">
              Narrow your list by course and due date.
            </p>
          </div>
        </div>

        <form onSubmit={applyFilters} className="filter-form">
          <div className="field">
            <label htmlFor="course">Course</label>
            <select
              id="course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
            >
              <option value="">All courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="from">Due from</label>
            <input
              id="from"
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="to">Due to</label>
            <input
              id="to"
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>

          <div className="filter-actions">
            <button type="submit" disabled={busy}>
              {busy ? "Loading..." : "Apply filters"}
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={clearFilters}
              disabled={busy}
            >
              Clear filters
            </button>
          </div>
        </form>

        {message && (
          <p className={`message ${messageType}`}>{message}</p>
        )}
      </section>

      <section className="deadline-section">
        <div className="section-heading">
          <div>
            <h2>Manage deadlines</h2>
            <p className="muted">
              Create and manage your manual and Classroom deadlines.
            </p>
          </div>
        </div>

        <AddDeadlineForm
          userId={user.id}
          courses={courses}
          onCourseCreated={handleCourseCreated}
          onDeadlineCreated={handleDeadlineCreated}
        />

        <DeadlineList
          deadlines={deadlines}
          loading={loading}
          error={error}
          togglingIds={togglingIds}
          deletingIds={deletingIds}
          onToggleComplete={handleToggleComplete}
          onEditClick={(deadline) => setEditingDeadline(deadline)}
          onDeleteConfirm={handleDeleteConfirm}
        />

        {editingDeadline && (
          <EditDeadlineModal
            userId={user.id}
            deadline={editingDeadline}
            courses={courses}
            onClose={() => setEditingDeadline(null)}
            onDeadlineUpdated={handleDeadlineUpdated}
          />
        )}
      </section>
    </main>
  );
}

export default App;
