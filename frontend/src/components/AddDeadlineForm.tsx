import { useState, type FormEvent } from "react";
import type { CourseItem, DeadlineItem } from "../types/deadline";
import { createCourse, createDeadline } from "../services/deadlineApi";

interface AddDeadlineFormProps {
  userId: string;
  courses: CourseItem[];
  onCourseCreated: (course: CourseItem) => void;
  onDeadlineCreated: (deadline: DeadlineItem) => void;
}

export function AddDeadlineForm({
  userId,
  courses,
  onCourseCreated,
  onDeadlineCreated,
}: AddDeadlineFormProps) {
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Quick manual course creation inline (FR-CLASS-10)
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState("");
  const [creatingCourse, setCreatingCourse] = useState(false);

  async function handleCreateCourse() {
    setFormError(null);
    const trimmed = newCourseName.trim();
    if (!trimmed) {
      setFormError("Course name cannot be empty.");
      return;
    }

    setCreatingCourse(true);
    try {
      const created = await createCourse(userId, trimmed);
      onCourseCreated(created);
      setCourseId(created.id);
      setNewCourseName("");
      setShowNewCourse(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to create course."
      );
    } finally {
      setCreatingCourse(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError("Title is required and cannot be blank.");
      return;
    }
    if (trimmedTitle.length > 255) {
      setFormError("Title must be at most 255 characters.");
      return;
    }
    if (!courseId) {
      setFormError("Please select a course.");
      return;
    }
    if (!dueDate) {
      setFormError("Due date is required.");
      return;
    }
    if (!dueTime) {
      setFormError("Due time is required.");
      return;
    }

    // Convert local date + time into UTC ISO string while sending YYYY-MM-DD and HH:MM
    const localDateTime = new Date(`${dueDate}T${dueTime}`);
    if (Number.isNaN(localDateTime.getTime())) {
      setFormError("Please enter a valid due date and time.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createDeadline(userId, {
        title: trimmedTitle,
        course_id: courseId,
        dueDate,
        dueTime,
        dueAt: localDateTime.toISOString(),
      });

      onDeadlineCreated(created);
      setTitle("");
      setDueDate("");
      setDueTime("");
      setSuccessMsg("Deadline added.");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save deadline."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Add deadline"
      style={{
        padding: "20px",
        marginBottom: "24px",
        borderRadius: "8px",
        border: "1px solid #cfd8dc",
        backgroundColor: "#f8fafc",
      }}
    >
      <h2 style={{ margin: "0 0 14px", fontSize: "18px", color: "#1a202c" }}>
        Add deadline
      </h2>

      {formError && (
        <div
          role="alert"
          style={{
            padding: "10px 14px",
            marginBottom: "14px",
            backgroundColor: "#fdecea",
            color: "#b71c1c",
            borderRadius: "6px",
            border: "1px solid #f5c6cb",
            fontSize: "14px",
          }}
        >
          {formError}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          style={{
            padding: "10px 14px",
            marginBottom: "14px",
            backgroundColor: "#e8f5e9",
            color: "#2e7d32",
            borderRadius: "6px",
            border: "1px solid #c8e6c9",
            fontSize: "14px",
          }}
        >
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate style={{ display: "grid", gap: "12px" }}>
        <div>
          <label
            htmlFor="deadline-title"
            style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}
          >
            Title *
          </label>
          <input
            id="deadline-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Submit Software Engineering Lab Report"
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "8px 10px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              fontSize: "14px",
            }}
          />
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
            <label
              htmlFor="deadline-course"
              style={{ fontSize: "13px", fontWeight: 600 }}
            >
              Course *
            </label>
            <button
              type="button"
              onClick={() => setShowNewCourse((prev) => !prev)}
              style={{
                background: "none",
                border: "none",
                color: "#1565c0",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 600,
                padding: 0,
              }}
            >
              {showNewCourse ? "Cancel new course" : "+ New course"}
            </button>
          </div>

          <select
            id="deadline-course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              fontSize: "14px",
              backgroundColor: "#fff",
            }}
          >
            <option value="">-- Select a course --</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {showNewCourse && (
            <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
              <input
                type="text"
                value={newCourseName}
                onChange={(e) => setNewCourseName(e.target.value)}
                placeholder="New course name (e.g., Operating Systems)"
                style={{
                  flex: 1,
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />
              <button
                type="button"
                disabled={creatingCourse}
                onClick={handleCreateCourse}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: "#334155",
                  color: "#fff",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {creatingCourse ? "Adding..." : "Add course"}
              </button>
            </div>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label
              htmlFor="deadline-date"
              style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}
            >
              Due date *
            </label>
            <input
              id="deadline-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="deadline-time"
              style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}
            >
              Due time *
            </label>
            <input
              id="deadline-time"
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
              }}
            />
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "4px" }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "9px 18px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: submitting ? "#94a3b8" : "#1565c0",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "14px",
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </section>
  );
}
