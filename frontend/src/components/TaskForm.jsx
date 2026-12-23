import { useState } from "react";

const emptyForm = { title: "", description: "", priority: "", dueDate: "" };

// Returns one message for each invalid field, for example { title: "..." }
function validate(form) {
  const errors = {};
  if (form.title.trim() === "") errors.title = "Title is required.";
  if (form.priority === "") errors.priority = "Please choose a priority.";
  if (form.dueDate === "") errors.dueDate = "Please enter a valid due date.";
  return errors;
}

// The same form adds and edits. "task" is null when adding a new task.
function TaskForm({ task, onSave, onCancel }) {
  // When editing, start with the values of the selected task
  const [form, setForm] = useState(
    task
      ? {
          title: task.title,
          description: task.description ?? "",
          priority: task.priority,
          dueDate: task.dueDate,
        }
      : emptyForm
  );
  const [errors, setErrors] = useState({}); // messages beside the fields
  const [serverError, setServerError] = useState(""); // message from the API
  const [saving, setSaving] = useState(false);

  // One handler for all fields: the input's name tells us what to update
  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    setServerError("");

    const newErrors = validate(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return; // do not call the API

    setSaving(true);
    try {
      await onSave(form);
      setForm(emptyForm); // clear the form only after a successful save
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSaving(false);
    }
  }

  // noValidate turns off browser popups so our own messages are shown
  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <h2>{task ? "Edit task" : "Add a task"}</h2>

      <div className="field">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          value={form.title}
          onChange={handleChange}
          autoFocus={Boolean(task)}
          aria-invalid={Boolean(errors.title)}
          aria-describedby="title-error"
        />
        <p className="field-error" id="title-error">{errors.title}</p>
      </div>

      <div className="field">
        <label htmlFor="description">Description (optional)</label>
        <textarea
          id="description"
          name="description"
          rows="3"
          value={form.description}
          onChange={handleChange}
        />
      </div>

      <div className="field">
        <label htmlFor="priority">Priority</label>
        <select
          id="priority"
          name="priority"
          value={form.priority}
          onChange={handleChange}
          aria-invalid={Boolean(errors.priority)}
          aria-describedby="priority-error"
        >
          <option value="">Choose a priority</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>
        <p className="field-error" id="priority-error">{errors.priority}</p>
      </div>

      <div className="field">
        <label htmlFor="dueDate">Due date</label>
        <input
          id="dueDate"
          name="dueDate"
          type="date"
          value={form.dueDate}
          onChange={handleChange}
          aria-invalid={Boolean(errors.dueDate)}
          aria-describedby="dueDate-error"
        />
        <p className="field-error" id="dueDate-error">{errors.dueDate}</p>
      </div>

      {serverError && <p className="form-error" role="alert">{serverError}</p>}

      <button type="submit" className="button primary" disabled={saving}>
        {saving ? "Saving..." : task ? "Save changes" : "Add task"}
      </button>
      {task && (
        <button type="button" className="button cancel" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      )}
    </form>
  );
}

export default TaskForm;
