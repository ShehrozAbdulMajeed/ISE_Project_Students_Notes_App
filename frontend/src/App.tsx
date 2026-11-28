import { useCallback, useEffect, useState } from "react";
import type { CourseItem, DeadlineItem } from "./types/deadline";
import {
  completeDeadline,
  deleteDeadline,
  fetchCourses,
  fetchDeadlines,
} from "./services/deadlineApi";
import { DeadlineList } from "./components/DeadlineList";
import { AddDeadlineForm } from "./components/AddDeadlineForm";
import { EditDeadlineModal } from "./components/EditDeadlineModal";
import {
  enablePushNotifications,
  listenForForegroundMessages,
} from "./services/pushNotification";

interface CurrentUser {
  id: string;
  email: string;
}

function App() {
  const [backendMessage, setBackendMessage] = useState("Checking backend...");
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingDeadline, setEditingDeadline] =
    useState<DeadlineItem | null>(null);

  const [notificationMessage, setNotificationMessage] = useState("");
  const [notificationLoading, setNotificationLoading] = useState(false);

  const API_BASE_URL = `${
    (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(
      /\/$/,
      ""
    )
  }/api`;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [deadlineItems, courseItems] = await Promise.all([
        fetchDeadlines(),
        fetchCourses(),
      ]);

      setDeadlines(deadlineItems);
      setCourses(courseItems);
    } catch (err) {
      setDeadlines([]);
      setCourses([]);
      setError(
        err instanceof Error ? err.message : "Failed to load deadlines."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function initializeApp() {
      try {
        const healthResponse = await fetch(`${API_BASE_URL}/health`);

        if (!healthResponse.ok) {
          throw new Error("Backend request failed.");
        }

        const healthData = await healthResponse.json();
        setBackendMessage(healthData.message);

        const authResponse = await fetch(`${API_BASE_URL}/auth/me`, {
          credentials: "include",
        });

        if (authResponse.status === 401) {
          setCurrentUser(null);
          setLoading(false);
          return;
        }

        if (!authResponse.ok) {
          throw new Error("Could not check your login session.");
        }

        const authData = await authResponse.json();
        setCurrentUser(authData.data);
      } catch (err) {
        console.error(err);
        setBackendMessage("Could not connect to backend.");
        setError(
          err instanceof Error
            ? err.message
            : "Application initialization failed."
        );
        setLoading(false);
      } finally {
        setAuthChecked(true);
      }
    }

    initializeApp();
  }, [API_BASE_URL]);

  useEffect(() => {
    if (currentUser) {
      void loadData();
    }
  }, [currentUser, loadData]);

  // Listen for Firebase messages while the website is open and active.
  useEffect(() => {
    if (!currentUser) return;

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    listenForForegroundMessages((title, body) => {
      setNotificationMessage(`${title}: ${body}`);
    })
      .then((stopListening) => {
        if (cancelled) {
          stopListening();
        } else {
          unsubscribe = stopListening;
        }
      })
      .catch((err) => {
        console.error("Foreground notification listener error:", err);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [currentUser]);

  async function handleRegister() {
    setAuthLoading(true);
    setAuthMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setAuthMessage(
        "Registration successful! Check the backend terminal for your verification link."
      );
      setAuthMode("login");
      setAuthPassword("");
    } catch (err) {
      setAuthMessage(
        err instanceof Error ? err.message : "Registration failed."
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogin() {
    setAuthLoading(true);
    setAuthMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      setCurrentUser(data.data);
      setAuthPassword("");
      setAuthMessage("");
    } catch (err) {
      setAuthMessage(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setAuthLoading(false);
    }
  }

  function handleDeadlineCreated() {
    void loadData();
  }

  function handleDeadlineUpdated() {
    setEditingDeadline(null);
    void loadData();
  }

  async function handleDeadlineComplete(deadline: DeadlineItem) {
    try {
      await completeDeadline(deadline.id);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not complete deadline."
      );
    }
  }

  async function handleDeadlineDelete(deadline: DeadlineItem) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${deadline.title}"?`
    );

    if (!confirmed) return;

    try {
      await deleteDeadline(deadline.id);

      if (editingDeadline?.id === deadline.id) {
        setEditingDeadline(null);
      }

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete deadline."
      );
    }
  }

  function handleCourseCreated(newCourse: CourseItem) {
    setCourses((previous) =>
      [...previous, newCourse].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );
  }

  async function handleEnableNotifications() {
    setNotificationLoading(true);
    setNotificationMessage("");

    try {
      await enablePushNotifications();
      setNotificationMessage("Notifications enabled successfully!");
    } catch (err) {
      setNotificationMessage(
        err instanceof Error
          ? err.message
          : "Could not enable notifications."
      );
    } finally {
      setNotificationLoading(false);
    }
  }

  async function handleLogout() {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      setCurrentUser(null);
      setDeadlines([]);
      setCourses([]);
      setEditingDeadline(null);
      setNotificationMessage("");
      setError(null);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logout failed.");
    }
  }

  return (
    <main
      style={{
        maxWidth: "820px",
        margin: "40px auto",
        padding: "0 20px",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <header style={{ marginBottom: "24px" }}>
        <h1 style={{ margin: 0, fontSize: "26px" }}>
          Student Notes and Deadline Management
        </h1>

        <p style={{ margin: "8px 0 0", color: "#666", fontSize: "14px" }}>
          {backendMessage}
        </p>
      </header>

      {!authChecked ? (
        <p>Checking your login session...</p>
      ) : currentUser ? (
        <>
          <section
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "24px",
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: "22px" }}>My Deadlines</h2>

              <p style={{ margin: "4px 0 0", color: "#666", fontSize: "14px" }}>
                Logged in as {currentUser.email}
              </p>
            </div>

            <button
              type="button"
              onClick={handleEnableNotifications}
              disabled={notificationLoading}
            >
              {notificationLoading ? "Enabling..." : "Enable Notifications"}
            </button>

            <button type="button" onClick={handleLogout}>
              Log out
            </button>

            {notificationMessage && (
              <p role="status" style={{ width: "100%", fontSize: "14px" }}>
                {notificationMessage}
              </p>
            )}
          </section>

          <AddDeadlineForm
            courses={courses}
            onCourseCreated={handleCourseCreated}
            onDeadlineCreated={handleDeadlineCreated}
          />

          <DeadlineList
            deadlines={deadlines}
            loading={loading}
            error={error}
            onEditClick={(deadline) => setEditingDeadline(deadline)}
            onCompleteClick={handleDeadlineComplete}
            onDeleteClick={handleDeadlineDelete}
          />

          {editingDeadline && (
            <EditDeadlineModal
              deadline={editingDeadline}
              courses={courses}
              onClose={() => setEditingDeadline(null)}
              onDeadlineUpdated={handleDeadlineUpdated}
            />
          )}
        </>
      ) : (
        <section
          style={{
            padding: "24px",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            backgroundColor: "#f8fafc",
          }}
        >
          <h2 style={{ marginTop: 0 }}>
            {authMode === "login" ? "Student Login" : "Create Student Account"}
          </h2>

          <form
            onSubmit={(event) => {
              event.preventDefault();

              if (authMode === "login") {
                void handleLogin();
              } else {
                void handleRegister();
              }
            }}
            style={{
              display: "grid",
              gap: "14px",
              maxWidth: "400px",
            }}
          >
            <label>
              Email address
              <input
                type="email"
                value={authEmail}
                onChange={(event) => setAuthEmail(event.target.value)}
                required
                style={{
                  display: "block",
                  width: "100%",
                  padding: "10px",
                  marginTop: "5px",
                  boxSizing: "border-box",
                }}
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={authPassword}
                onChange={(event) => setAuthPassword(event.target.value)}
                minLength={8}
                required
                style={{
                  display: "block",
                  width: "100%",
                  padding: "10px",
                  marginTop: "5px",
                  boxSizing: "border-box",
                }}
              />
            </label>

            <button type="submit" disabled={authLoading}>
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                  ? "Log In"
                  : "Create Account"}
            </button>
          </form>

          {authMessage && <p role="status">{authMessage}</p>}

          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === "login" ? "register" : "login");
              setAuthMessage("");
            }}
            style={{ marginTop: "15px" }}
          >
            {authMode === "login"
              ? "Don't have an account? Register"
              : "Already registered? Log in"}
          </button>
        </section>
      )}
    </main>
  );
}

export default App;