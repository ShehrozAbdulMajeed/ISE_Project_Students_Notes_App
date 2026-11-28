import type { DeadlineItem } from "../types/deadline";

interface DeadlineListProps {
  deadlines: DeadlineItem[];
  loading: boolean;
  error: string | null;
  onEditClick?: (deadline: DeadlineItem) => void;
  onCompleteClick?: (deadline: DeadlineItem) => void;
  onDeleteClick?: (deadline: DeadlineItem) => void;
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
  onEditClick,
  onCompleteClick,
  onDeleteClick,
}: DeadlineListProps) {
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
    <ul
      style={{
        listStyle: "none",
        padding: 0,
        margin: 0,
        display: "grid",
        gap: "12px",
      }}
    >
      {deadlines.map((item) => (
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
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "6px",
              }}
            >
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
                  backgroundColor:
                    item.source === "CLASSROOM" ? "#e3f2fd" : "#ede7f6",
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

          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div
              style={{
                textAlign: "right",
                fontSize: "14px",
                color: item.dueAt ? "#2d3748" : "#718096",
              }}
            >
              <div style={{ fontWeight: 500 }}>
                {formatDueDate(item.dueAt)}
              </div>

              <div
                style={{
                  fontSize: "12px",
                  marginTop: "4px",
                  color: "#718096",
                }}
              >
                {item.completed ? "Done" : "Pending"}
              </div>
            </div>

            {!item.completed && onCompleteClick && (
              <button
                type="button"
                onClick={() => onCompleteClick(item)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #a5d6a7",
                  backgroundColor: "#e8f5e9",
                  color: "#256029",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Complete
              </button>
            )}

            {!item.completed && onEditClick && (
              <button
                type="button"
                onClick={() => onEditClick(item)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#f8fafc",
                  color: "#1e293b",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Edit
              </button>
            )}

            {onDeleteClick && (
              <button
                type="button"
                onClick={() => onDeleteClick(item)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #ef9a9a",
                  backgroundColor: "#ffebee",
                  color: "#b71c1c",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}