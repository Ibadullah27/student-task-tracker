import { useState } from "react";
import { sendRequest } from "../api.js";
import Logo from "./Logo.jsx";

// The texts of the four forms that this page can show
const FORMS = {
  signIn: {
    title: ["Your tasks", "are waiting."],
    intro: "Sign in with your email and password to see your tasks.",
    button: "Sign in",
  },
  signUp: {
    title: ["Start your", "task list."],
    intro: "Create an account to keep your tasks private and in one place.",
    button: "Create account",
  },
  forgot: {
    title: ["Forgot your", "password?"],
    intro: "Enter your email and we will send you a link to choose a new one.",
    button: "Send link",
  },
  reset: {
    title: ["Choose a", "new password."],
    intro: "You will use it the next time you sign in.",
    button: "Save password",
  },
};

// One page for signing in, creating an account and resetting a password
function AuthPage({ notice, resetToken, onSignIn, onReset, themeToggle }) {
  const [mode, setMode] = useState(resetToken ? "reset" : "signIn");
  const [message, setMessage] = useState(notice); // the yellow box
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({}); // messages beside the fields
  const [serverError, setServerError] = useState("");
  const [sending, setSending] = useState(false);

  const form = FORMS[mode];
  const needsEmail = mode !== "reset";
  const needsPassword = mode !== "forgot";
  const isNewPassword = mode === "signUp" || mode === "reset";

  function validate() {
    const newErrors = {};
    if (needsEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }
    if (needsPassword && password === "") {
      newErrors.password = "Password is required.";
    } else if (isNewPassword && password.length < 8) {
      newErrors.password = "Use at least 8 characters.";
    }
    return newErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSending(true);
    try {
      if (mode === "reset") {
        const data = await sendRequest("/auth/reset-password", {
          method: "POST",
          body: { password },
          token: resetToken,
        });
        onReset(data.message);
      } else if (mode === "forgot") {
        const data = await sendRequest("/auth/forgot-password", {
          method: "POST",
          body: { email: email.trim() },
        });
        switchMode("signIn", data.message);
      } else {
        const data = await sendRequest(mode === "signUp" ? "/auth/signup" : "/auth/login", {
          method: "POST",
          body: { email: email.trim(), password },
        });
        // A new account must confirm its email first, so it gets no token yet
        if (data.token) onSignIn(data);
        else switchMode("signIn", data.message);
      }
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSending(false);
    }
  }

  function switchMode(newMode, newMessage = "") {
    setMode(newMode);
    setMessage(newMessage);
    setPassword("");
    setShowPassword(false);
    setErrors({});
    setServerError("");
  }

  return (
    <div className="auth">
      <main className="auth-main">
        <div className="auth-box">
          <Logo />
          <h1>
            {form.title[0]} <span>{form.title[1]}</span>
          </h1>
          <p className="auth-intro">{form.intro}</p>

          {message && <p className="notice" role="status">{message}</p>}

          <form onSubmit={handleSubmit} noValidate>
            {needsEmail && (
              <div className="field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby="email-error"
                />
                <p className="field-error" id="email-error">{errors.email}</p>
              </div>
            )}

            {needsPassword && (
              <div className="field">
                <label htmlFor="password">
                  {mode === "reset" ? "New password" : "Password"}
                  {isNewPassword && " (at least 8 characters)"}
                </label>
                <div className="password-box">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isNewPassword ? "new-password" : "current-password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby="password-error"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <p className="field-error" id="password-error">{errors.password}</p>
              </div>
            )}

            {mode === "signIn" && (
              <p className="auth-forgot">
                <button type="button" onClick={() => switchMode("forgot")}>
                  Forgot password?
                </button>
              </p>
            )}

            {serverError && <p className="form-error" role="alert">{serverError}</p>}

            <button type="submit" className="button primary" disabled={sending}>
              {sending ? "Please wait..." : form.button}
            </button>
          </form>

          {mode === "signIn" && (
            <p className="auth-switch">
              New here?{" "}
              <button type="button" onClick={() => switchMode("signUp")}>Create an account</button>
            </p>
          )}
          {(mode === "signUp" || mode === "forgot") && (
            <p className="auth-switch">
              {mode === "signUp" ? "Already have an account?" : "Remember it?"}{" "}
              <button type="button" onClick={() => switchMode("signIn")}>Sign in</button>
            </p>
          )}
          {mode === "reset" && (
            <p className="auth-switch">
              Link expired?{" "}
              <button type="button" onClick={() => onReset()}>Back to sign in</button>
            </p>
          )}
        </div>
      </main>

      <aside className="auth-panel">
        {themeToggle}
        <svg className="auth-art" viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="200" cy="200" r="198" />
          <circle cx="214" cy="208" r="140" />
          <path d="M150 212l42 42 78-92" />
        </svg>
        <p className="auth-slogan">
          Plan the work. <span>Finish it on time.</span>
        </p>
      </aside>
    </div>
  );
}

export default AuthPage;
