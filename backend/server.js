import "dotenv/config"; // loads the values from backend/.env
import express from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_KEY, CLIENT_URL } = process.env;
const PORT = process.env.PORT || 5000;

// Stop early with a clear message if a setting is missing
if (!SUPABASE_URL || !SUPABASE_KEY || !CLIENT_URL) {
  throw new Error("Set SUPABASE_URL, SUPABASE_KEY and CLIENT_URL first.");
}

// Only the backend talks to the database
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const app = express();
app.use(cors({ origin: CLIENT_URL })); // only our frontend may call this API
app.use(express.json()); // reads JSON request bodies into req.body

// ---------- Helper functions ----------

// Checks the format AND that the date really exists (rejects 2026-02-30)
function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  // JavaScript turns 30 February into 2 March, so compare every part
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// An ID must be a positive whole number
function isValidId(id) {
  return /^\d+$/.test(id) && Number(id) > 0 && Number.isSafeInteger(Number(id));
}

// Copies only the supported fields, so unknown fields are ignored
function pickTaskFields(body = {}) {
  const task = {};
  for (const field of ["title", "description", "priority", "dueDate", "status"]) {
    if (body[field] !== undefined) task[field] = body[field];
  }
  if (typeof task.title === "string") task.title = task.title.trim();
  return task;
}

// Returns an error message, or null when the task is valid.
// requireAll = true for POST and PUT, false for PATCH.
function validateTask(task, requireAll) {
  if (requireAll || task.title !== undefined) {
    if (typeof task.title !== "string" || task.title === "") {
      return "Title is required.";
    }
  }
  if (requireAll || task.priority !== undefined) {
    if (!["Low", "Medium", "High"].includes(task.priority)) {
      return "Priority must be Low, Medium or High.";
    }
  }
  if (requireAll || task.dueDate !== undefined) {
    if (!isValidDate(task.dueDate)) {
      return "Please enter a valid due date.";
    }
  }
  if (task.status !== undefined && !["Pending", "Done"].includes(task.status)) {
    return "Status must be Pending or Done.";
  }
  // Description is optional: it may be missing, null or text
  if (task.description != null && typeof task.description !== "string") {
    return "Description must be text.";
  }
  return null;
}

// Logs the real problem for the developer, sends a safe message to the user
function sendServerError(res, error) {
  console.error("Server error:", error.message);
  res.status(500).json({ message: "Something went wrong on the server." });
}

// ---------- Routes ----------

// GET all tasks
app.get("/api/tasks", async (req, res) => {
  try {
    const { data, error } = await supabase.from("tasks").select("*").order("id");
    if (error) throw error; // Supabase returns errors instead of throwing them
    res.json(data);
  } catch (error) {
    sendServerError(res, error);
  }
});

// GET one task
app.get("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: "Task not found." });

    // maybeSingle() gives null when no row matches
    const { data, error } = await supabase
      .from("tasks").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ message: "Task not found." });
    res.json(data);
  } catch (error) {
    sendServerError(res, error);
  }
});

// POST: create a task
app.post("/api/tasks", async (req, res) => {
  try {
    const task = pickTaskFields(req.body);
    const message = validateTask(task, true);
    if (message) return res.status(400).json({ message });

    // If status is missing, the database sets it to Pending
    const { data, error } = await supabase
      .from("tasks").insert(task).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    sendServerError(res, error);
  }
});

// Shared by PUT and PATCH: validates, updates and sends the changed task
async function updateTask(req, res, requireAll) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: "Task not found." });

    const task = pickTaskFields(req.body);
    const message = validateTask(task, requireAll);
    if (message) return res.status(400).json({ message });
    if (Object.keys(task).length === 0) {
      return res
        .status(400)
        .json({ message: "Provide at least one valid field to update." });
    }

    // Fields that were not sent keep their old values
    const { data, error } = await supabase
      .from("tasks").update(task).eq("id", id).select().maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ message: "Task not found." });
    res.json(data);
  } catch (error) {
    sendServerError(res, error);
  }
}

// PUT: full update (title, priority and dueDate are required)
app.put("/api/tasks/:id", (req, res) => updateTask(req, res, true));

// PATCH: partial update (used by the Pending/Done button)
app.patch("/api/tasks/:id", (req, res) => updateTask(req, res, false));

// DELETE a task
app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(404).json({ message: "Task not found." });

    const { data, error } = await supabase
      .from("tasks").delete().eq("id", id).select().maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task deleted successfully." });
  } catch (error) {
    sendServerError(res, error);
  }
});

// Any other URL
app.use((req, res) => {
  res.status(404).json({ message: "Route not found." });
});

// Errors raised before a route runs, such as broken JSON in the request
app.use((error, req, res, next) => {
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: "Invalid request body." });
  }
  sendServerError(res, error);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
