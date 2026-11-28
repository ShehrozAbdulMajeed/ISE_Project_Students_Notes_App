import { useEffect, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_BASE_URL;

type Course = {
  id: string;
  name: string;
};

type Deadline = {
  id: string;
  title: string;
  courseId: string | null;
  courseName: string | null;
  dueAt: string | null;
  source: string;
  completed: boolean;
  completedAt: string | null;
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
  const [courses, setCourses] = useState<Course[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [courseId, setCourseId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
const [messageType, setMessageType] = useState<"success" | "error">("error");

  const [busy, setBusy] = useState(false);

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

  async function loadCourses() {
    const result = await request("/courses");
    setCourses(result.data ?? []);
  }

  async function loadDeadlines(filters?: {
    courseId?: string;
    from?: string;
    to?: string;
  }) {
    const params = new URLSearchParams();

    if (filters?.courseId) params.set("courseId", filters.courseId);
    if (filters?.from) params.set("from", filters.from);
    if (filters?.to) params.set("to", filters.to);

    const query = params.toString();
    const result = await request(`/deadlines${query ? `?${query}` : ""}`);

    setDeadlines(result.data ?? []);
  }

  async function loadDashboard() {
    await Promise.all([loadCourses(), loadDeadlines()]);
  }

  useEffect(() => {
    async function checkSession() {
      try {
        const result = await request("/auth/me");
        setUser(result.data);
        await loadDashboard();
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    checkSession();
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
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
      await loadDashboard();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login failed.");
setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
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


  } catch (error) {
  setMessageType("error");
  setMessage(
    error instanceof Error ? error.message : "Registration failed."
  );
}
finally {
    setBusy(false);
  }
}

  async function applyFilters(event: React.FormEvent<HTMLFormElement>) {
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
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not load deadlines."
      );
setMessageType("error");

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
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not load deadlines."
      );
setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Logout failed.");
    } finally {
      setUser(null);
      setCourses([]);
      setDeadlines([]);
      setCourseId("");
      setFrom("");
      setTo("");
    }
  }

  function formatDate(value: string | null) {
    if (!value) return "No due date";

    return new Date(value).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  if (loading) {
    return <main className="page"><p>Checking your session...</p></main>;
  }

  if (!user) {
    return (
      <main className="page">
        <section className="login-card">
          <p className="eyebrow">STUDENT NOTES & DEADLINES</p>
          <h1>{isRegistering ? "Create your account" : "Welcome back"}</h1>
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
    ? isRegistering ? "Creating account..." : "Logging in..."
    : isRegistering ? "Create account" : "Log in"}
</button>
          </form>

<p className="auth-toggle">
  {isRegistering ? "Already have an account?" : "Don't have an account?"}
  {" "}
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
      </header>

      <section className="filter-card">
        <div className="section-heading">
          <div>
            <h2>Filter deadlines</h2>
            <p className="muted">Narrow your list by course and due date.</p>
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
            <h2>Deadlines</h2>
            <p className="muted">
              {deadlines.length} {deadlines.length === 1 ? "result" : "results"}
            </p>
          </div>
        </div>

        {deadlines.length === 0 ? (
          <div className="empty-state">
            <h3>No deadlines found</h3>
            <p>Try changing your filters or clearing them to see all deadlines.</p>
          </div>
        ) : (
          <div className="deadline-list">
            {deadlines.map((deadline) => (
              <article className="deadline-card" key={deadline.id}>
                <div className="deadline-main">
                  <h3>{deadline.title}</h3>
                  <p className="muted">
                    {deadline.courseName || "No course assigned"}
                  </p>
                  <p className="due-date">{formatDate(deadline.dueAt)}</p>
                </div>
                <div className="deadline-meta">
                  <span className="source-tag">{deadline.source}</span>
                  <span
                    className={`status ${
                      deadline.completed ? "completed" : "pending"
                    }`}
                  >
                    {deadline.completed ? "Completed" : "Pending"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
