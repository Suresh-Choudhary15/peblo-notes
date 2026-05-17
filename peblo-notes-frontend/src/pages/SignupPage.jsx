// src/pages/SignupPage.jsx

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authStyles } from "./LoginPage";

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      await signup(name, email, password);
      navigate("/");
    } catch (err) {
      setError(err.message || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-glow" />

      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-brand-dot" />
          <span className="auth-brand-name">Peblo Notes</span>
        </div>

        <h1 className="auth-heading">Create account</h1>
        <p className="auth-subheading">Your AI workspace awaits</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="field-group">
            <label htmlFor="name" className="field-label">
              Full name
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field-input"
              placeholder="Jane Smith"
            />
          </div>

          <div className="field-group">
            <label htmlFor="email" className="field-label">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-input"
              placeholder="you@example.com"
            />
          </div>

          <div className="field-group">
            <label htmlFor="password" className="field-label">
              Password
              <span className="field-hint"> — min. 8 characters</span>
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-input"
              placeholder="••••••••"
            />

            {/* Inline password strength bar */}
            {password.length > 0 && (
              <div className="strength-bar-track">
                <div
                  className="strength-bar-fill"
                  style={{
                    width: `${Math.min((password.length / 16) * 100, 100)}%`,
                    background:
                      password.length < 8
                        ? "#e87070"
                        : password.length < 12
                          ? "#e8a838"
                          : "#70c97a",
                  }}
                />
              </div>
            )}
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <span className="auth-error-icon">⚠</span> {error}
            </div>
          )}

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? <span className="auth-spinner" /> : "Create account"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{" "}
          <Link to="/login" className="auth-link">
            Sign in →
          </Link>
        </p>
      </div>

      <style>{authStyles + signupExtra}</style>
    </div>
  );
}

const signupExtra = `
  .field-hint {
    color: var(--auth-muted);
    font-size: 0.68rem;
    text-transform: none;
    letter-spacing: 0;
  }

  .strength-bar-track {
    height: 3px;
    background: var(--auth-border);
    border-radius: 99px;
    overflow: hidden;
    margin-top: 0.4rem;
  }

  .strength-bar-fill {
    height: 100%;
    border-radius: 99px;
    transition: width 0.3s ease, background 0.3s ease;
  }
`;
