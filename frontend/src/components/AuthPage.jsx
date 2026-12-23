import { useState } from "react";
import { sendRequest } from "../api.js";
import Logo from "./Logo.jsx";

// One page for both signing in and creating an account
function AuthPage({ notice, onSignIn, themeToggle }) {
  const [isNew, setIsNew] = useState(false); // true = create account
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({}); // messages beside the fields
  const [serverError, setServerError] = useState("");
  const [sending, setSending] = useState(false);

  function validate() {
    const newErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }
    if (password === "") {
      newErrors.password = "Password is required.";
    } else if (isNew && password.length < 8) {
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
      // Both routes answer with { token, refreshToken, email }
      const session = await sendRequest(isNew ? "/auth/signup" : "/auth/login", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      onSignIn(session);
    } catch (error) {
      setServerError(error.message);
      setSending(false);
    }
  }

  function switchMode() {
    setIsNew(!isNew);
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
            {isNew ? "Start your" : "Your tasks"}{" "}
            <span>{isNew ? "task list." : "are waiting."}</span>
          </h1>
          <p className="auth-intro">
            {isNew
              ? "Create an account to keep your tasks private and in one place."
              : "Sign in with your email and password to see your tasks."}
          </p>

          {notice && <p className="notice" role="status">{notice}</p>}

          <form onSubmit={handleSubmit} noValidate>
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

            <div className="field">
              <label htmlFor="password">
                Password{isNew && " (at least 8 characters)"}
              </label>
              <div className="password-box">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isNew ? "new-password" : "current-password"}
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

            {serverError && <p className="form-error" role="alert">{serverError}</p>}

            <button type="submit" className="button primary" disabled={sending}>
              {sending ? "Please wait..." : isNew ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            {isNew ? "Already have an account?" : "New here?"}{" "}
            <button type="button" onClick={switchMode}>
              {isNew ? "Sign in" : "Create an account"}
            </button>
          </p>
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
