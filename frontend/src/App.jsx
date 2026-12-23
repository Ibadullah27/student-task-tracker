import { useEffect, useState } from "react";
import AuthPage from "./components/AuthPage.jsx";
import TasksPage from "./components/TasksPage.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";

// Reads the saved session, so a refresh does not sign the user out
function getSavedSession() {
  try {
    return JSON.parse(localStorage.getItem("session"));
  } catch {
    return null;
  }
}

// Shows the sign-in page, or the tasks when someone is signed in
function App() {
  const [session, setSession] = useState(getSavedSession); // { token, email }
  const [notice, setNotice] = useState(""); // for example "session expired"
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");

  // index.css picks its colours from this attribute
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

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
  return <TasksPage session={session} onSignOut={endSession} themeToggle={themeToggle} />;
}

export default App;
