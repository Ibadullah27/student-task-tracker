import { useEffect, useState } from "react";
import Header from "./components/Header.jsx";
import TaskForm from "./components/TaskForm.jsx";
import TaskList from "./components/TaskList.jsx";

// The backend address comes from frontend/.env
const TASKS_URL = `${import.meta.env.VITE_API_URL}/api/tasks`;

// Sends a request to the backend and returns its JSON.
// Throws an error with a friendly message if anything goes wrong.
async function sendRequest(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    // fetch fails like this when the server cannot be reached
    throw new Error("Could not reach the server. Please try again in a moment.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || "Something went wrong. Please try again.");
  }
  return data;
}

function App() {
  const [tasks, setTasks] = useState([]); // the complete list of tasks
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); // problem while loading the list
  const [actionError, setActionError] = useState(""); // problem with a card button
  const [editingTask, setEditingTask] = useState(null); // null = adding

  // The empty [] means: load the tasks once, when the page opens
  useEffect(() => {
    async function loadTasks() {
      try {
        setTasks(await sendRequest(TASKS_URL));
        setError("");
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }
    loadTasks();
  }, []);

  // Puts the changed task in place of the old one
  function replaceTask(changedTask) {
    setTasks((current) =>
      current.map((task) => (task.id === changedTask.id ? changedTask : task))
    );
  }

  // Called by TaskForm. The API returns the new task with its id.
  async function addTask(form) {
    const newTask = await sendRequest(TASKS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setTasks((current) => [...current, newTask]);
  }

  // Called by TaskForm in edit mode
  async function saveEdit(form) {
    const changedTask = await sendRequest(`${TASKS_URL}/${editingTask.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    replaceTask(changedTask);
    setEditingTask(null); // go back to the add form
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setActionError("");
    try {
      await sendRequest(`${TASKS_URL}/${task.id}`, { method: "DELETE" });
      setTasks((current) => current.filter((item) => item.id !== task.id));
      // Close the edit form if it was showing the deleted task
      setEditingTask((current) => (current?.id === task.id ? null : current));
    } catch (error) {
      setActionError(error.message);
    }
  }

  return (
    <>
      <Header />
      <main className="layout">
        {/* A new key makes React build a fresh form for the selected task */}
        <TaskForm
          key={editingTask ? editingTask.id : "new"}
          task={editingTask}
          onSave={editingTask ? saveEdit : addTask}
          onCancel={() => setEditingTask(null)}
        />
        <section>
          <h2>Tasks</h2>
          {actionError && <p className="form-error" role="alert">{actionError}</p>}
          <TaskList
            tasks={tasks}
            loading={loading}
            error={error}
            onEdit={setEditingTask}
            onDelete={deleteTask}
          />
        </section>
      </main>
    </>
  );
}

export default App;
