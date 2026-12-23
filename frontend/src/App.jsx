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
  const [error, setError] = useState("");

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

  // Called by TaskForm. The API returns the new task with its id.
  async function addTask(form) {
    const newTask = await sendRequest(TASKS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setTasks((current) => [...current, newTask]);
  }

  return (
    <>
      <Header />
      <main className="layout">
        <TaskForm onSave={addTask} />
        <section>
          <h2>Tasks</h2>
          <TaskList tasks={tasks} loading={loading} error={error} />
        </section>
      </main>
    </>
  );
}

export default App;
