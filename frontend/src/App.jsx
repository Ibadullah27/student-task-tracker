import { useEffect, useState } from "react";
import { getSavedSession } from "./api.js";
import AuthPage from "./components/AuthPage.jsx";
import TasksPage from "./components/TasksPage.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";

// The links in our emails open this page with extra data after the # sign,
// for example #access_token=...&type=recovery
function readEmailLink() {
  const data = new URLSearchParams(window.location.hash.slice(1));
  if (!data.has("access_token") && !data.has("error")) return {};
  // Remove the token from the address bar and the browser history
  window.history.replaceState(null, "", window.location.pathname);

  if (data.has("error")) {
    return { notice: "This link is not valid or has expired. Please ask for a new one." };
  }
  if (data.get("type") === "recovery") return { resetToken: data.get("access_token") };
  return { notice: "Your email is confirmed. You can sign in now." };
}
const emailLink = readEmailLink(); // runs once, when the page opens

// Shows the sign-in page, or the tasks when someone is signed in
function App() {
  // Starts with the saved session, so a page refresh does not sign the user out
  const [session, setSession] = useState(getSavedSession);
  const [notice, setNotice] = useState(emailLink.notice || "");
  const [resetToken, setResetToken] = useState(emailLink.resetToken);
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

  // Used after signing out and after choosing a new password
  function endSession(message = "") {
    localStorage.removeItem("session");
    setNotice(message);
    setSession(null);
    setResetToken(undefined);
  }

  const themeToggle = (
    <ThemeToggle
      theme={theme}
      onToggle={() => setTheme(theme === "dark" ? "light" : "dark")}
    />
  );

  if (resetToken || !session) {
    return (
      <AuthPage
        key={resetToken ? "reset" : "sign-in"} // a new key starts with an empty form
        notice={notice}
        resetToken={resetToken}
        onSignIn={startSession}
        onReset={endSession}
        themeToggle={themeToggle}
      />
    );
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
