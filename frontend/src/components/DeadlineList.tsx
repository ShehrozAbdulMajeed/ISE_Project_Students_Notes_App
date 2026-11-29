import { useState } from "react";
import type { DeadlineItem } from "../types/deadline";

interface DeadlineListProps {
  deadlines: DeadlineItem[];
  loading: boolean;
  error: string | null;
  togglingIds?: Record<string, boolean>;
  deletingIds?: Record<string, boolean>;
  onToggleComplete?: (deadline: DeadlineItem) => void;
  onEditClick?: (deadline: DeadlineItem) => void;
  onDeleteConfirm?: (deadline: DeadlineItem) => void;
}

function formatDueDate(dueAt: string | null): string {
  if (!dueAt) return "No due date";
  const date = new Date(dueAt);
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function DeadlineList({
  deadlines,
  loading,
  error,
  togglingIds = {},
  deletingIds = {},
  onToggleComplete,
  onEditClick,
  onDeleteConfirm,
}: DeadlineListProps) {
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  if (loading) {
    return <p style={{ color: "#555" }}>Loading deadlines...</p>;
  }

  if (error) {
    return (
      <div
        role="alert"
        style={{
          padding: "12px 16px",
          backgroundColor: "#fdecea",
          color: "#b71c1c",
          borderRadius: "6px",
          border: "1px solid #f5c6cb",
        }}
      >
        {error}
      </div>
    );
  }

  if (deadlines.length === 0) {
    return (
      <div
        style={{
          padding: "24px",
          textAlign: "center",
          border: "1px dashed #ccc",
          borderRadius: "8px",
          color: "#666",
        }}
      >
        No deadlines yet
      </div>
    );
  }

  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "12px" }}>
      {deadlines.map((item) => {
        const isToggling = Boolean(togglingIds[item.id]);
        const isDeleting = Boolean(deletingIds[item.id]);
        const isConfirming = confirmingDeleteId === item.id;

        return (
          <li
            key={item.id}
            style={{
              padding: "16px",
              borderRadius: "8px",
              border: "1px solid",
              borderColor: item.completed ? "#d9d9d9" : "#cfd8dc",
              backgroundColor: item.completed ? "#f5f5f5" : "#ffffff",
              opacity: item.completed ? 0.72 : 1,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
              {onToggleComplete && (
                <input
                  type="checkbox"
                  checked={item.completed}
                  disabled={isToggling || isDeleting}
                  onChange={() => onToggleComplete(item)}
                  aria-label={`Mark "${item.title}" as ${item.completed ? "incomplete" : "complete"}`}
                  style={{
                    width: "18px",
                    height: "18px",
                    marginTop: "3px",
                    cursor: isToggling || isDeleting ? "wait" : "pointer",
                  }}
                />
              )}

              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px", flexWrap: "wrap" }}>
                  <span
                    style={{
                      fontWeight: 600,
                      fontSize: "16px",
                      textDecoration: item.completed ? "line-through" : "none",
                      color: item.completed ? "#616161" : "#1a202c",
                    }}
                  >
                    {item.title}
                  </span>

                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "999px",
                      backgroundColor: item.source === "CLASSROOM" ? "#e3f2fd" : "#ede7f6",
                      color: item.source === "CLASSROOM" ? "#1565c0" : "#4527a0",
                    }}
                  >
                    {item.source}
                  </span>

                  {item.completed && (
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        backgroundColor: "#e8f5e9",
                        color: "#2e7d32",
                      }}
                    >
                      Completed
                    </span>
                  )}
                </div>

                <div style={{ fontSize: "14px", color: "#4a5568" }}>
                  <strong>Course:</strong> {item.courseName}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <div style={{ textAlign: "right", fontSize: "14px", color: item.dueAt ? "#2d3748" : "#718096", marginRight: "4px" }}>
                <div style={{ fontWeight: 500 }}>{formatDueDate(item.dueAt)}</div>
                <div style={{ fontSize: "12px", marginTop: "4px", color: "#718096" }}>
                  {item.completed ? "Done" : "Pending"}
                </div>
              </div>

              {onEditClick && !isConfirming && (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onEditClick(item)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#f8fafc",
                    color: "#1e293b",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isDeleting ? "not-allowed" : "pointer",
                  }}
                >
                  Edit
                </button>
              )}

              {onDeleteConfirm && !isConfirming && (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmingDeleteId(item.id)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #fecaca",
                    backgroundColor: "#fef2f2",
                    color: "#b91c1c",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isDeleting ? "wait" : "pointer",
                  }}
                >
                  Delete
                </button>
              )}

              {onDeleteConfirm && isConfirming && (
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => {
                      setConfirmingDeleteId(null);
                      onDeleteConfirm(item);
                    }}
                    style={{
                      padding: "6px 10px",
                      borderRadius: "6px",
                      border: "none",
                      backgroundColor: "#dc2626",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: isDeleting ? "wait" : "pointer",
                    }}
                  >
                    {isDeleting ? "Deleting..." : "Confirm Delete"}
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setConfirmingDeleteId(null)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#ffffff",
                      color: "#334155",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}