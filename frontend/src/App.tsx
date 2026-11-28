import { useCallback, useEffect, useState } from "react";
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

const DEV_USERS = [
  { label: "User A (Tayyab - 5 deadlines)", id: "11111111-1111-4111-8111-111111111111" },
  { label: "User B (Other student - 1 deadline)", id: "22222222-2222-4222-8222-222222222222" },
  { label: "User C (Empty - 0 deadlines)", id: "33333333-3333-4333-8333-333333333333" },
  { label: "Unauthenticated (401 test)", id: "" },
];

function App() {
  const [selectedUserId, setSelectedUserId] = useState(DEV_USERS[0].id);
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingDeadline, setEditingDeadline] = useState<DeadlineItem | null>(null);
  const [togglingIds, setTogglingIds] = useState<Record<string, boolean>>({});
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});

  const loadData = useCallback(async (userId: string) => {
    setLoading(true);
    setError(null);
    try {
      const [deadlineItems, courseItems] = await Promise.all([
        fetchDeadlines(userId),
        fetchCourses(userId),
      ]);
      setDeadlines(deadlineItems);
      setCourses(courseItems);
    } catch (err) {
      setDeadlines([]);
      setCourses([]);
      setError(err instanceof Error ? err.message : "Failed to load deadlines");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(selectedUserId);
  }, [selectedUserId, loadData]);

  function handleDeadlineCreated() {
    loadData(selectedUserId);
  }

  function handleDeadlineUpdated() {
    loadData(selectedUserId);
  }

  async function handleToggleComplete(target: DeadlineItem) {
    if (!selectedUserId) return;
    setTogglingIds((prev) => ({ ...prev, [target.id]: true }));
    try {
      const updated = await toggleDeadlineComplete(
        selectedUserId,
        target.id,
        !target.completed
      );
      setDeadlines((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update completion status"
      );
    } finally {
      setTogglingIds((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
    }
  }

  async function handleDeleteConfirm(target: DeadlineItem) {
    if (!selectedUserId) return;
    setDeletingIds((prev) => ({ ...prev, [target.id]: true }));
    try {
      await deleteDeadline(selectedUserId, target.id);
      setDeadlines((prev) => prev.filter((item) => item.id !== target.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete deadline"
      );
    } finally {
      setDeletingIds((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
    }
  }

  function handleCourseCreated(newCourse: CourseItem) {
    setCourses((prev) =>
      [...prev, newCourse].sort((a, b) => a.name.localeCompare(b.name))
    );
  }

  return (
    <main style={{ maxWidth: "820px", margin: "40px auto", padding: "0 20px", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "24px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "24px" }}>My Deadlines</h1>
          <p style={{ margin: "4px 0 0", color: "#666", fontSize: "14px" }}>
            Combined Classroom and manual deadlines sorted by soonest due date
          </p>
        </div>

        <div>
          <label htmlFor="dev-user-select" style={{ fontSize: "12px", display: "block", color: "#555", marginBottom: "4px" }}>
            Dev Session Stub (until S01 login merges):
          </label>
          <select
            id="dev-user-select"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid #ccc" }}
          >
            {DEV_USERS.map((u) => (
              <option key={u.label} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {selectedUserId && (
        <AddDeadlineForm
          userId={selectedUserId}
          courses={courses}
          onCourseCreated={handleCourseCreated}
          onDeadlineCreated={handleDeadlineCreated}
        />
      )}

      <DeadlineList
        deadlines={deadlines}
        loading={loading}
        error={error}
        togglingIds={togglingIds}
        deletingIds={deletingIds}
        onToggleComplete={selectedUserId ? handleToggleComplete : undefined}
        onEditClick={selectedUserId ? (d) => setEditingDeadline(d) : undefined}
        onDeleteConfirm={selectedUserId ? handleDeleteConfirm : undefined}
      />

      {editingDeadline && selectedUserId && (
        <EditDeadlineModal
          userId={selectedUserId}
          deadline={editingDeadline}
          courses={courses}
          onClose={() => setEditingDeadline(null)}
          onDeadlineUpdated={handleDeadlineUpdated}
        />
      )}
    </main>
  );
}

export default App;