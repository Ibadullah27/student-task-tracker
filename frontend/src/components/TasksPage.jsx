import { useEffect, useState } from "react";
import { refreshSession, sendRequest } from "../api.js";
import Header from "./Header.jsx";
import TaskForm from "./TaskForm.jsx";
import TaskList from "./TaskList.jsx";

function TasksPage({ session, onNewSession, onSignOut, themeToggle }) {
  const [tasks, setTasks] = useState([]); // the complete list of tasks
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); // problem while loading the list
  const [actionError, setActionError] = useState(""); // problem with a card button
  const [editingTask, setEditingTask] = useState(null); // null = adding
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Every task request carries the token of the signed-in user
  async function request(path, options) {
    try {
      return await sendRequest(path, { ...options, token: session.token });
    } catch (error) {
      if (error.status !== 401) throw error;
    }

    // 401 means the token has expired: get a new one and try once more
    try {
      const newSession = await refreshSession();
      onNewSession(newSession);
      return await sendRequest(path, { ...options, token: newSession.token });
    } catch (error) {
      // Still 401: the user really has to sign in again
      if (error.status === 401) onSignOut(error.message);
      throw error;
    }
  }

  // The empty [] means: load the tasks once, when the page opens
  useEffect(() => {
    async function loadTasks() {
      try {
        setTasks(await request("/tasks"));
        setError("");
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }
    loadTasks();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Puts the changed task in place of the old one
  function replaceTask(changedTask) {
    setTasks((current) =>
      current.map((task) => (task.id === changedTask.id ? changedTask : task))
    );
  }

  // Called by TaskForm. The API returns the new task with its id.
  async function addTask(form) {
    const newTask = await request("/tasks", { method: "POST", body: form });
    setTasks((current) => [...current, newTask]);
  }

  // Called by TaskForm in edit mode
  async function saveEdit(form) {
    replaceTask(await request(`/tasks/${editingTask.id}`, { method: "PUT", body: form }));
    setEditingTask(null); // go back to the add form
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setActionError("");
    try {
      await request(`/tasks/${task.id}`, { method: "DELETE" });
      setTasks((current) => current.filter((item) => item.id !== task.id));
      // Close the edit form if it was showing the deleted task
      setEditingTask((current) => (current?.id === task.id ? null : current));
    } catch (error) {
      setActionError(error.message);
    }
  }

  // One click switches Pending to Done, or Done to Pending
  async function toggleStatus(task) {
    setActionError("");
    try {
      const status = task.status === "Pending" ? "Done" : "Pending";
      replaceTask(await request(`/tasks/${task.id}`, { method: "PATCH", body: { status } }));
    } catch (error) {
      setActionError(error.message);
    }
  }

  // Counted from ALL tasks, so search and filter never change it
  const pendingCount = tasks.filter((task) => task.status === "Pending").length;

  // A separate list for the screen: a task must match the search AND the filter
  const visibleTasks = tasks.filter(
    (task) =>
      task.title.toLowerCase().includes(search.trim().toLowerCase()) &&
      (statusFilter === "All" || task.status === statusFilter)
  );

  return (
    <>
      <Header
        pendingCount={pendingCount}
        email={session.email}
        onSignOut={() => onSignOut()}
        themeToggle={themeToggle}
      />
      <main className="layout">
        {/* A new key makes React build a fresh form for the selected task */}
        <TaskForm
          key={editingTask ? editingTask.id : "new"}
          task={editingTask}
          onSave={editingTask ? saveEdit : addTask}
          onCancel={() => setEditingTask(null)}
        />
        <section>
          <h2>Your tasks</h2>
          <div className="toolbar">
            <input
              type="search"
              aria-label="Search by title"
              placeholder="Search by title"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="filters" role="group" aria-label="Filter by status">
              {["All", "Pending", "Done"].map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
          {actionError && <p className="form-error" role="alert">{actionError}</p>}
          <TaskList
            tasks={visibleTasks}
            loading={loading}
            error={error}
            emptyMessage={
              tasks.length === 0
                ? "No tasks yet. Add your first task using the form."
                : "No tasks match your search or filter."
            }
            onEdit={setEditingTask}
            onDelete={deleteTask}
            onToggle={toggleStatus}
          />
        </section>
      </main>
    </>
  );
}

export default TasksPage;
