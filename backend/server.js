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

// The server must not remember a signed-in user between requests
const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };

// Only the backend talks to the database
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, clientOptions);

// Columns sent to the frontend (user_id stays on the server)
const TASK_COLUMNS = "id, title, description, priority, dueDate, status";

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

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// Returns an error message, or null when the email and password are valid
function validateAccount(email, password) {
  if (!isValidEmail(email)) return "Please enter a valid email address.";
  return validatePassword(password);
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    return "Password must be 8 to 72 characters.";
  }
  return null;
}

// The part of a Supabase session that the frontend needs.
// token: proves who the user is, lasts about an hour.
// refreshToken: gets a new token without asking for the password again.
function toSession({ session, user }) {
  return {
    token: session.access_token,
    refreshToken: session.refresh_token,
    email: user.email,
  };
}

// Checks the email and password with Supabase Auth.
// A new client is used each time, so one user's session never
// mixes with another user's or with the main database client.
async function signIn(email, password) {
  const authClient = createClient(SUPABASE_URL, SUPABASE_KEY, clientOptions);
  const { data, error } = await authClient.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return toSession(data);
}

// Runs before every task route: finds out who is making the request
async function requireUser(req, res, next) {
  try {
    const [type, token] = (req.headers.authorization || "").split(" ");
    if (type !== "Bearer" || !token) {
      return res.status(401).json({ message: "Please sign in first." });
    }
    const { data, error } = await supabase.auth.getUser(token);
    if (error) {
      if (error.status >= 400 && error.status < 500 && error.status !== 429) {
        return res
          .status(401)
          .json({ message: "Your session has expired. Please sign in again." });
      }
      throw error;
    }
    req.userId = data.user.id;
    req.token = token;
    next();
  } catch (error) {
    sendServerError(res, error);
  }
}

// Logs the real problem for the developer, sends a safe message to the user
function sendServerError(res, error) {
  console.error("Server error:", error.message);
  res.status(500).json({ message: "Something went wrong on the server." });
}

// Known Supabase Auth problems and the answers we send for them
const AUTH_ERRORS = {
  // The same message for a wrong email or password gives nothing away
  invalid_credentials: [401, "Email or password is incorrect."],
  email_not_confirmed: [403, "Please confirm your email first. Open the link we sent you."],
  user_already_exists: [400, "An account with this email already exists."],
  email_exists: [400, "An account with this email already exists."],
  weak_password: [400, "Please choose a stronger password."],
  email_address_invalid: [400, "Please enter a valid email address."],
  validation_failed: [400, "Please enter a valid email address."],
};

function sendAuthError(res, error) {
  if (error.status === 429) {
    return res.status(429).json({ message: "Too many attempts. Please wait and try again." });
  }
  const known = AUTH_ERRORS[error.code];
  if (known) return res.status(known[0]).json({ message: known[1] });
  sendServerError(res, error);
}

// ---------- Account routes ----------

// POST: create an account
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    const message = validateAccount(email, password);
    if (message) return res.status(400).json({ message });

    // Supabase stores only a hash of the password, never the password itself.
    // It also emails a confirmation link that opens our frontend.
    const authClient = createClient(SUPABASE_URL, SUPABASE_KEY, clientOptions);
    const { data, error } = await authClient.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: CLIENT_URL },
    });
    if (error) throw error;

    // There is a session only when "Confirm email" is turned off in Supabase
    if (data.session) return res.status(201).json(toSession(data));
    res.status(201).json({
      message: "Check your email and open the link to confirm your account. If you already have an account, sign in.",
    });
  } catch (error) {
    sendAuthError(res, error);
  }
});

// POST: sign in to an existing account
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }
    res.json(await signIn(email.trim(), password));
  } catch (error) {
    sendAuthError(res, error);
  }
});

// POST: email a link for choosing a new password
app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    const { email } = req.body ?? {};
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    const authClient = createClient(SUPABASE_URL, SUPABASE_KEY, clientOptions);
    const { error } = await authClient.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: CLIENT_URL,
    });
    if (error) throw error;
    // The same answer for every email, so nobody can find out who has an account
    res.json({ message: "If this email has an account, we have sent a link to reset the password." });
  } catch (error) {
    sendAuthError(res, error);
  }
});

// POST: save the new password. The token comes from the link in the email.
app.post("/api/auth/reset-password", requireUser, async (req, res) => {
  try {
    const { password } = req.body ?? {};
    const message = validatePassword(password);
    if (message) return res.status(400).json({ message });

    const { error } = await supabase.auth.admin.updateUserById(req.userId, { password });
    if (error) throw error;

    // Sign out every device that used the old password. An error here is fine:
    // it means Supabase has already ended the sessions.
    await supabase.auth.admin.signOut(req.token, "global");
    res.json({ message: "Password changed. Sign in with your new password." });
  } catch (error) {
    sendAuthError(res, error);
  }
});

// POST: get a new token when the old one has expired
app.post("/api/auth/refresh", async (req, res) => {
  const expired = { message: "Your session has expired. Please sign in again." };
  try {
    const { refreshToken } = req.body ?? {};
    if (typeof refreshToken !== "string" || !refreshToken) {
      return res.status(401).json(expired);
    }
    const authClient = createClient(SUPABASE_URL, SUPABASE_KEY, clientOptions);
    const { data, error } = await authClient.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (error?.status >= 400 && error.status < 500 && error.status !== 429) {
      return res.status(401).json(expired);
    }
    if (error) throw error;
    res.json(toSession(data));
  } catch (error) {
    sendServerError(res, error);
  }
});

// ---------- Task routes ----------

app.use("/api/tasks", requireUser); // every task route needs a signed-in user

// GET all tasks of this user
app.get("/api/tasks", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("tasks").select(TASK_COLUMNS).eq("user_id", req.userId).order("id");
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
      .from("tasks").select(TASK_COLUMNS)
      .eq("id", id).eq("user_id", req.userId).maybeSingle();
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
      .from("tasks").insert({ ...task, user_id: req.userId })
      .select(TASK_COLUMNS).single();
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
      .from("tasks").update(task)
      .eq("id", id).eq("user_id", req.userId) // only the owner can change it
      .select(TASK_COLUMNS).maybeSingle();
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
      .from("tasks").delete()
      .eq("id", id).eq("user_id", req.userId)
      .select("id").maybeSingle();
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
