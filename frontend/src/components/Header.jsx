// Top bar with the title and the number of pending tasks
function Header({ pendingCount }) {
  return (
    <header className="header">
      <div className="header-inner">
        <h1>Student Task Tracker</h1>
        <p>Pending tasks: <strong>{pendingCount}</strong></p>
      </div>
    </header>
  );
}

export default Header;
