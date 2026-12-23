import TaskCard from "./TaskCard.jsx";

// Decides what to show: loading, error, empty message or the cards
function TaskList({ tasks, loading, error, onEdit, onDelete }) {
  if (loading) {
    return <p className="message" role="status">Loading...</p>;
  }
  if (error) {
    return <p className="message message-error" role="alert">{error}</p>;
  }
  if (tasks.length === 0) {
    return <p className="message">No tasks yet. Add your first task using the form.</p>;
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </ul>
  );
}

export default TaskList;
