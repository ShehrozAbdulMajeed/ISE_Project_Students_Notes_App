
import { useState, type FormEvent } from "react";
import type { CourseItem, DeadlineItem } from "../types/deadline";
import { updateDeadline } from "../services/deadlineApi";

interface EditDeadlineModalProps {
  deadline: DeadlineItem;
  courses: CourseItem[];
  onClose: () => void;
  onDeadlineUpdated: (updated: DeadlineItem) => void;
}

function toLocalInputParts(isoString: string | null): {
  dueDate: string;
  dueTime: string;
} {
  const d = isoString
    ? new Date(isoString)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");

  return {
    dueDate: `${year}-${month}-${day}`,
    dueTime: `${hours}:${minutes}`,
  };
}

export function EditDeadlineModal({
  deadline,
  courses,
  onClose,
  onDeadlineUpdated,
}: EditDeadlineModalProps) {
  const initialParts = toLocalInputParts(deadline.dueAt);
  const [title, setTitle] = useState(deadline.title);
  const [courseId, setCourseId] = useState<string>(deadline.courseId ?? "");
  const [dueDate, setDueDate] = useState(initialParts.dueDate);
  const [dueTime, setDueTime] = useState(initialParts.dueTime);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Title cannot be empty or whitespace only.");
      return;
    }

    if (!dueDate || !dueTime) {
      setError("Both due date and due time are required.");
      return;
    }

    const localDueAt = new Date(`${dueDate}T${dueTime}:00`);
    if (Number.isNaN(localDueAt.getTime())) {
      setError("Please enter a valid due date and time.");
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateDeadline(deadline.id, {
        title: trimmedTitle,
        course_id: courseId || null,
        dueDate,
        dueTime,
        dueAt: localDueAt.toISOString(),
      });

      onDeadlineUpdated(updated);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update deadline."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-deadline-title"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        zIndex: 50,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "460px",
          backgroundColor: "#ffffff",
          borderRadius: "10px",
          padding: "20px",
          boxShadow: "0 10px 25px rgba(0, 0, 0, 0.15)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "14px",
          }}
        >
          <h2
            id="edit-deadline-title"
            style={{ margin: 0, fontSize: "18px" }}
          >
            Edit Deadline
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            style={{
              background: "transparent",
              border: "none",
              fontSize: "18px",
              cursor: "pointer",
              color: "#64748b",
            }}
          >
            ✕
          </button>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              padding: "10px 12px",
              marginBottom: "12px",
              borderRadius: "6px",
              backgroundColor: "#fdecea",
              color: "#b71c1c",
              border: "1px solid #f5c6cb",
              fontSize: "13px",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "12px" }}>
          <div>
            <label
              htmlFor="edit-deadline-title-input"
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 600,
                marginBottom: "4px",
              }}
            >
              Title
            </label>
            <input
              id="edit-deadline-title-input"
              type="text"
              maxLength={255}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="edit-deadline-course-select"
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 600,
                marginBottom: "4px",
              }}
            >
              Course
            </label>
            <select
              id="edit-deadline-course-select"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                boxSizing: "border-box",
              }}
            >
              <option value="">General (No Course)</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
            }}
          >
            <div>
              <label
                htmlFor="edit-deadline-date-input"
                style={{
                  display: "block",
                  fontSize: "13px",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Due Date
              </label>
              <input
                id="edit-deadline-date-input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                htmlFor="edit-deadline-time-input"
                style={{
                  display: "block",
                  fontSize: "13px",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Due Time
              </label>
              <input
                id="edit-deadline-time-input"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "8px",
              marginTop: "6px",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: "8px 14px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: "8px 16px",
                borderRadius: "6px",
                border: "none",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontWeight: 600,
                cursor: submitting ? "not-allowed" : "pointer",
              }}
            >
              {submitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
