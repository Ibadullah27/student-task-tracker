import Logo from "./Logo.jsx";

// Top bar: title, number of pending tasks, and the signed-in user
function Header({ pendingCount, email, onSignOut, themeToggle }) {
  return (
    <header className="header">
      <div className="header-inner">
        <h1><Logo /></h1>
        <p className="pending">
          Pending tasks: <strong>{pendingCount}</strong>
        </p>
        <div className="account">
          <span className="email">{email}</span>
          {themeToggle}
          <button type="button" className="button" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
