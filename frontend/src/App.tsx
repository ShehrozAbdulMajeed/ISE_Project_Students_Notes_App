import { useEffect, useState } from "react";
import type { DeadlineItem } from "./types/deadline";
import { fetchDeadlines } from "./services/deadlineApi";
import { DeadlineList } from "./components/DeadlineList";

const DEV_USERS = [
  { label: "User A (Tayyab - 5 deadlines)", id: "11111111-1111-4111-8111-111111111111" },
  { label: "User B (Other student - 1 deadline)", id: "22222222-2222-4222-8222-222222222222" },
  { label: "User C (Empty - 0 deadlines)", id: "33333333-3333-4333-8333-333333333333" },
  { label: "Unauthenticated (401 test)", id: "" },
];

function App() {
  const [selectedUserId, setSelectedUserId] = useState(DEV_USERS[0].id);
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const items = await fetchDeadlines(selectedUserId);
        if (active) setDeadlines(items);
      } catch (err) {
        if (active) {
          setDeadlines([]);
          setError(err instanceof Error ? err.message : "Failed to load deadlines");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [selectedUserId]);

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

      <DeadlineList deadlines={deadlines} loading={loading} error={error} />
    </main>
  );
}

export default App;
