import TaskCard from "./TaskCard.jsx";

// Decides what to show: loading, error, empty message or the cards
function TaskList({ tasks, loading, error, emptyMessage, onEdit, onDelete, onToggle }) {
  if (loading) {
    return <p className="message" role="status">Loading...</p>;
  }
  if (error) {
    return <p className="message message-error" role="alert">{error}</p>;
  }
  if (tasks.length === 0) {
    return <p className="message">{emptyMessage}</p>;
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggle={onToggle}
        />
      ))}
    </ul>
  );
}

export default TaskList;
