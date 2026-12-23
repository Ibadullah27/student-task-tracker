// "2026-12-30" becomes "30 Dec 2026". The parts are passed separately
// so the day never shifts because of the timezone.
function formatDate(dueDate) {
  const [year, month, day] = dueDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Today's date as YYYY-MM-DD from the user's own calendar.
// toISOString() is not used because it gives the UTC date.
function getLocalToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// Shows one task with its buttons
function TaskCard({ task, onEdit, onDelete, onToggle }) {
  // YYYY-MM-DD text can be compared directly. Due today is not overdue.
  const isOverdue = task.status === "Pending" && task.dueDate < getLocalToday();

  return (
    <li className={`card ${task.status === "Done" ? "card-done" : ""}`}>
      <div className="card-top">
        <h3>{task.title}</h3>
        <span className={`status status-${task.status.toLowerCase()}`}>{task.status}</span>
      </div>

      {task.description && <p className="description">{task.description}</p>}

      <dl className="details">
        <div>
          <dt>Priority</dt>
          <dd className={`priority priority-${task.priority.toLowerCase()}`}>
            {task.priority}
          </dd>
        </div>
        <div>
          <dt>Due</dt>
          <dd>{formatDate(task.dueDate)}</dd>
          {isOverdue && <dd className="overdue">Overdue</dd>}
        </div>
      </dl>

      <div className="actions">
        <button type="button" className="button" onClick={() => onToggle(task)}>
          {task.status === "Pending" ? "Mark as Done" : "Mark as Pending"}
        </button>
        <button type="button" className="button" onClick={() => onEdit(task)}>Edit</button>
        <button type="button" className="button danger" onClick={() => onDelete(task)}>
          Delete
        </button>
      </div>
    </li>
  );
}

export default TaskCard;
