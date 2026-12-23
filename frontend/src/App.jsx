import { useEffect, useState } from "react";
import { getSavedSession } from "./api.js";
import AuthPage from "./components/AuthPage.jsx";
import TasksPage from "./components/TasksPage.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";

// Shows the sign-in page, or the tasks when someone is signed in
function App() {
  // Starts with the saved session, so a page refresh does not sign the user out
  const [session, setSession] = useState(getSavedSession);
  const [notice, setNotice] = useState(""); // for example "session expired"
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");

  // index.css picks its colours from this attribute
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Used after signing in and after getting a new token
  function startSession(newSession) {
    localStorage.setItem("session", JSON.stringify(newSession));
    setNotice("");
    setSession(newSession);
  }

  function endSession(message = "") {
    localStorage.removeItem("session");
    setNotice(message);
    setSession(null);
  }

  const themeToggle = (
    <ThemeToggle
      theme={theme}
      onToggle={() => setTheme(theme === "dark" ? "light" : "dark")}
    />
  );

  if (!session) {
    return <AuthPage notice={notice} onSignIn={startSession} themeToggle={themeToggle} />;
  }
  return (
    <TasksPage
      key={session.email}
      session={session}
      onNewSession={startSession}
      onSignOut={endSession}
      themeToggle={themeToggle}
    />
  );
}

export default App;
