import { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import "./App.css";

// ─── Supabase Config ────────────────────────────────────────────────────────
// Replace with your actual Supabase URL and anon key
const SUPABASE_URL = "https://your-project.supabase.co";
const SUPABASE_ANON_KEY = "your-anon-key";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ─── Icons ───────────────────────────────────────────────────────────────────
const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const SpinnerIcon = () => (
  <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 2a10 10 0 0 1 10 10" />
  </svg>
);

// ─── Task Item Component ──────────────────────────────────────────────────────
function TaskItem({ task, onToggle, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const [toggling, setToggling] = useState(false);

  const handleToggle = async () => {
    setToggling(true);
    await onToggle(task.id, task.is_complete);
    setToggling(false);
  };

  const handleDelete = async () => {
    setDeleting(true);
    await onDelete(task.id);
  };

  return (
    <li className={`task-item${task.is_complete ? " completed" : ""}${deleting ? " exiting" : ""}`}>
      <button
        className={`check-btn${task.is_complete ? " checked" : ""}${toggling ? " spinning" : ""}`}
        onClick={handleToggle}
        aria-label={task.is_complete ? "Mark incomplete" : "Mark complete"}
        disabled={toggling}
      >
        {toggling ? <SpinnerIcon /> : task.is_complete ? <CheckIcon /> : null}
      </button>

      <span className="task-text">{task.title}</span>

      <span className="task-date">
        {new Date(task.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
      </span>

      <button
        className="delete-btn"
        onClick={handleDelete}
        aria-label="Delete task"
        disabled={deleting}
      >
        {deleting ? <SpinnerIcon /> : <TrashIcon />}
      </button>
    </li>
  );
}

// ─── App Component ────────────────────────────────────────────────────────────
export default function App() {
  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all"); // all | active | done

  // ── Fetch tasks ────────────────────────────────────────────────────────────
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setError(error.message);
    else setTasks(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  // ── Add task ───────────────────────────────────────────────────────────────
  const addTask = async () => {
    const title = input.trim();
    if (!title) return;
    setAdding(true);
    const { data, error } = await supabase
      .from("todos")
      .insert([{ title, is_complete: false }])
      .select()
      .single();

    if (error) setError(error.message);
    else setTasks((prev) => [data, ...prev]);
    setInput("");
    setAdding(false);
  };

  // ── Toggle task ────────────────────────────────────────────────────────────
  const toggleTask = async (id, current) => {
    const { data, error } = await supabase
      .from("todos")
      .update({ is_complete: !current })
      .eq("id", id)
      .select()
      .single();

    if (error) setError(error.message);
    else setTasks((prev) => prev.map((t) => (t.id === id ? data : t)));
  };

  // ── Delete task ────────────────────────────────────────────────────────────
  const deleteTask = async (id) => {
    const { error } = await supabase.from("todos").delete().eq("id", id);
    if (error) setError(error.message);
    else setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  // ── Filtered tasks ─────────────────────────────────────────────────────────
  const filtered = tasks.filter((t) => {
    if (filter === "active") return !t.is_complete;
    if (filter === "done") return t.is_complete;
    return true;
  });

  const doneCount = tasks.filter((t) => t.is_complete).length;
  const totalCount = tasks.length;

  return (
    <div className="app-shell">
      {/* Decorative background */}
      <div className="bg-texture" aria-hidden="true" />

      <main className="card">
        {/* Header */}
        <header className="card-header">
          <div className="header-label">Personal</div>
          <h1 className="app-title">My Tasks</h1>
          <p className="app-subtitle">
            {totalCount === 0
              ? "A clean slate — enjoy it."
              : `${doneCount} of ${totalCount} complete`}
          </p>
          {totalCount > 0 && (
            <div className="progress-bar-wrap">
              <div
                className="progress-bar-fill"
                style={{ width: `${Math.round((doneCount / totalCount) * 100)}%` }}
              />
            </div>
          )}
        </header>

        {/* Filter tabs */}
        <nav className="filter-tabs">
          {["all", "active", "done"].map((f) => (
            <button
              key={f}
              className={`filter-tab${filter === f ? " active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </nav>

        {/* Error banner */}
        {error && (
          <div className="error-banner">
            <span>⚠ {error}</span>
            <button onClick={() => setError(null)}>×</button>
          </div>
        )}

        {/* Task list */}
        <section className="task-section">
          {loading ? (
            <div className="loading-state">
              <SpinnerIcon />
              <span>Fetching tasks…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">✦</span>
              <p>
                {filter === "all"
                  ? "No tasks yet. Start with something small."
                  : filter === "active"
                  ? "Nothing left to do!"
                  : "Nothing completed yet."}
              </p>
            </div>
          ) : (
            <ul className="task-list">
              {filtered.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                />
              ))}
            </ul>
          )}
        </section>

        {/* Input area */}
        <footer className="input-area">
          <div className="input-row">
            <input
              className="task-input"
              type="text"
              placeholder="Add a new task…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
              disabled={adding}
              aria-label="New task"
            />
            <button
              className="add-btn"
              onClick={addTask}
              disabled={adding || !input.trim()}
              aria-label="Add task"
            >
              {adding ? <SpinnerIcon /> : <PlusIcon />}
            </button>
          </div>
          <p className="input-hint">Press Enter to add</p>
        </footer>
      </main>
    </div>
  );
}
