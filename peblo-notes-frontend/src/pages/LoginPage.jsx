// src/pages/LoginPage.jsx

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      {/* Background grain + glow */}
      <div className="auth-glow" />

      <div className="auth-card">
        {/* Wordmark */}
        <div className="auth-brand">
          <span className="auth-brand-dot" />
          <span className="auth-brand-name">Peblo Notes</span>
        </div>

        <h1 className="auth-heading">Welcome back</h1>
        <p className="auth-subheading">Sign in to your workspace</p>

        <form onSubmit={handleSubmit} className="auth-form">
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
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-input"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <span className="auth-error-icon">⚠</span> {error}
            </div>
          )}

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? <span className="auth-spinner" /> : "Sign in"}
          </button>
        </form>

        <p className="auth-footer">
          No account?{" "}
          <Link to="/signup" className="auth-link">
            Create one →
          </Link>
        </p>
      </div>

      <style>{authStyles}</style>
    </div>
  );
}

// Styles scoped to auth pages — shared with SignupPage via the same string
export const authStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Mono:wght@300;400&display=swap');

  :root {
    --auth-bg:       #111110;
    --auth-card:     #1a1a18;
    --auth-border:   #2e2e2b;
    --auth-amber:    #e8a838;
    --auth-amber-dim:#a07020;
    --auth-text:     #e8e6e1;
    --auth-muted:    #7a7870;
    --auth-error-bg: #2a1a1a;
    --auth-error:    #e87070;
    --auth-input-bg: #141413;
    --radius:        10px;
  }

  .auth-shell {
    min-height: 100vh;
    background: var(--auth-bg);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    font-family: 'DM Mono', monospace;
    position: relative;
    overflow: hidden;
  }

  /* Warm amber ambient glow */
  .auth-glow {
    position: absolute;
    top: -200px;
    left: 50%;
    transform: translateX(-50%);
    width: 700px;
    height: 400px;
    background: radial-gradient(ellipse at center, rgba(232,168,56,0.08) 0%, transparent 70%);
    pointer-events: none;
  }

  .auth-card {
    background: var(--auth-card);
    border: 1px solid var(--auth-border);
    border-radius: 16px;
    padding: 2.75rem 2.5rem;
    width: 100%;
    max-width: 420px;
    position: relative;
    box-shadow:
      0 0 0 1px rgba(255,255,255,0.03) inset,
      0 32px 64px rgba(0,0,0,0.5);
    animation: cardIn 0.45s cubic-bezier(0.16,1,0.3,1) both;
  }

  @keyframes cardIn {
    from { opacity: 0; transform: translateY(18px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .auth-brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 2rem;
  }

  .auth-brand-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--auth-amber);
    box-shadow: 0 0 8px var(--auth-amber);
    animation: pulse 2.4s ease-in-out infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.5; }
  }

  .auth-brand-name {
    font-family: 'Playfair Display', serif;
    color: var(--auth-text);
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: 0.01em;
  }

  .auth-heading {
    font-family: 'Playfair Display', serif;
    color: var(--auth-text);
    font-size: 1.85rem;
    font-weight: 700;
    line-height: 1.15;
    margin: 0 0 0.35rem;
  }

  .auth-subheading {
    color: var(--auth-muted);
    font-size: 0.82rem;
    margin: 0 0 2rem;
  }

  .auth-form {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
  }

  .field-group {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .field-label {
    font-size: 0.72rem;
    color: var(--auth-muted);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .field-input {
    background: var(--auth-input-bg);
    border: 1px solid var(--auth-border);
    border-radius: var(--radius);
    color: var(--auth-text);
    font-family: 'DM Mono', monospace;
    font-size: 0.875rem;
    padding: 0.7rem 0.9rem;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
    width: 100%;
    box-sizing: border-box;
  }

  .field-input::placeholder { color: #3d3d3a; }

  .field-input:focus {
    border-color: var(--auth-amber-dim);
    box-shadow: 0 0 0 3px rgba(232,168,56,0.1);
  }

  .auth-error {
    background: var(--auth-error-bg);
    border: 1px solid rgba(232,112,112,0.25);
    border-radius: var(--radius);
    color: var(--auth-error);
    font-size: 0.8rem;
    padding: 0.65rem 0.9rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    animation: shake 0.35s ease;
  }

  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25%       { transform: translateX(-5px); }
    75%       { transform: translateX(5px); }
  }

  .auth-error-icon { font-style: normal; }

  .auth-btn {
    margin-top: 0.5rem;
    background: var(--auth-amber);
    color: #111110;
    border: none;
    border-radius: var(--radius);
    font-family: 'DM Mono', monospace;
    font-size: 0.875rem;
    font-weight: 400;
    letter-spacing: 0.04em;
    padding: 0.8rem 1rem;
    cursor: pointer;
    transition: opacity 0.2s, transform 0.15s, box-shadow 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    box-shadow: 0 4px 16px rgba(232,168,56,0.25);
  }

  .auth-btn:hover:not(:disabled) {
    opacity: 0.9;
    transform: translateY(-1px);
    box-shadow: 0 6px 20px rgba(232,168,56,0.35);
  }

  .auth-btn:active:not(:disabled) { transform: translateY(0); }

  .auth-btn:disabled { opacity: 0.5; cursor: not-allowed; }

  .auth-spinner {
    width: 16px;
    height: 16px;
    border: 2px solid rgba(17,17,16,0.3);
    border-top-color: #111110;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    display: inline-block;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  .auth-footer {
    text-align: center;
    color: var(--auth-muted);
    font-size: 0.8rem;
    margin-top: 1.75rem;
  }

  .auth-link {
    color: var(--auth-amber);
    text-decoration: none;
    transition: opacity 0.15s;
  }

  .auth-link:hover { opacity: 0.75; }
`;
