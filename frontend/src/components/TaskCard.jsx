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

// Shows one task with its buttons
function TaskCard({ task, onEdit, onDelete }) {
  return (
    <li className="card">
      <div className="card-top">
        <h3>{task.title}</h3>
        <span className="status">{task.status}</span>
      </div>

      {task.description && <p className="description">{task.description}</p>}

      <dl className="details">
        <div>
          <dt>Priority</dt>
          <dd>{task.priority}</dd>
        </div>
        <div>
          <dt>Due</dt>
          <dd>{formatDate(task.dueDate)}</dd>
        </div>
      </dl>

      <div className="actions">
        <button type="button" onClick={() => onEdit(task)}>Edit</button>
        <button type="button" className="danger" onClick={() => onDelete(task)}>
          Delete
        </button>
      </div>
    </li>
  );
}

export default TaskCard;
