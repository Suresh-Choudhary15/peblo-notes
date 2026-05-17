// src/pages/PublicNote.jsx

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { sharedApi } from "../utils/api";

export default function PublicNote() {
  const { shareId } = useParams();
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    sharedApi
      .get(shareId)
      .then((d) => setNote(d.note))
      .catch((err) => setError(err.message || "This note is not available."))
      .finally(() => setLoading(false));
  }, [shareId]);

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  return (
    <div className="pn-shell">
      {/* Ambient glow */}
      <div className="pn-glow" />

      {/* Nav bar */}
      <header className="pn-nav">
        <Link to="/" className="pn-brand">
          <span className="pn-brand-dot" />
          <span className="pn-brand-name">Peblo Notes</span>
        </Link>
        <Link to="/signup" className="pn-cta">
          Start writing →
        </Link>
      </header>

      <div className="pn-content">
        {loading && (
          <div className="pn-center">
            <div className="pn-spinner" />
          </div>
        )}

        {!loading && error && (
          <div className="pn-center">
            <div className="pn-error-card">
              <span className="pn-error-glyph">✦</span>
              <h2 className="pn-error-title">Note unavailable</h2>
              <p className="pn-error-msg">{error}</p>
              <Link to="/" className="pn-error-link">
                Go to Peblo →
              </Link>
            </div>
          </div>
        )}

        {!loading && note && (
          <article className="pn-article">
            {/* Tags */}
            {note.tags?.length > 0 && (
              <div className="pn-tags">
                {note.tags.map((t) => (
                  <span key={t} className="pn-tag">
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* Title */}
            <h1 className="pn-title">{note.title}</h1>

            {/* Meta */}
            <div className="pn-meta">
              <span>
                By <strong>{note.author}</strong>
              </span>
              <span className="pn-meta-sep">·</span>
              <span>Updated {formatDate(note.updatedAt)}</span>
            </div>

            {/* Divider */}
            <div className="pn-rule" />

            {/* Body */}
            <div className="pn-body">
              {note.content.split("\n").map((line, i) =>
                line.trim() === "" ? (
                  <div key={i} className="pn-blank-line" />
                ) : (
                  <p key={i} className="pn-para">
                    {line}
                  </p>
                ),
              )}
            </div>

            {/* Footer */}
            <div className="pn-footer">
              <span>Shared via Peblo Notes</span>
              <Link to="/signup" className="pn-footer-cta">
                Create your own workspace →
              </Link>
            </div>
          </article>
        )}
      </div>

      <style>{pnStyles}</style>
    </div>
  );
}

const pnStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=DM+Mono:wght@300;400&display=swap');

  .pn-shell {
    min-height: 100vh;
    background: #0e0e0d;
    font-family: 'DM Mono', monospace;
    position: relative;
    overflow-x: hidden;
  }

  .pn-glow {
    position: fixed;
    top: -100px; left: 50%;
    transform: translateX(-50%);
    width: 800px; height: 300px;
    background: radial-gradient(ellipse, rgba(232,168,56,0.06) 0%, transparent 65%);
    pointer-events: none;
  }

  /* Nav */
  .pn-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1.1rem 2.5rem;
    border-bottom: 1px solid #1e1e1c;
    backdrop-filter: blur(8px);
    position: sticky;
    top: 0;
    z-index: 10;
    background: rgba(14,14,13,0.85);
  }

  .pn-brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-decoration: none;
  }

  .pn-brand-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    background: #e8a838;
    box-shadow: 0 0 8px #e8a838;
  }

  .pn-brand-name {
    font-family: 'Playfair Display', serif;
    color: #e2e0db;
    font-size: 0.95rem;
    font-weight: 700;
  }

  .pn-cta {
    color: #e8a838;
    text-decoration: none;
    font-size: 0.78rem;
    letter-spacing: 0.04em;
    transition: opacity 0.15s;
    border: 1px solid rgba(232,168,56,0.25);
    padding: 0.35rem 0.8rem;
    border-radius: 6px;
    background: rgba(232,168,56,0.07);
  }

  .pn-cta:hover { opacity: 0.75; }

  /* Content */
  .pn-content {
    max-width: 720px;
    margin: 0 auto;
    padding: 4rem 2rem 6rem;
  }

  .pn-center {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 60vh;
  }

  .pn-spinner {
    width: 28px; height: 28px;
    border: 2px solid #272724;
    border-top-color: #e8a838;
    border-radius: 50%;
    animation: pnSpin 0.7s linear infinite;
  }

  @keyframes pnSpin { to { transform: rotate(360deg); } }

  .pn-error-card {
    text-align: center;
    padding: 3rem 2rem;
    animation: pnFadeUp 0.4s ease both;
  }

  @keyframes pnFadeUp {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }

  .pn-error-glyph { font-size: 2rem; color: #2a2a26; }
  .pn-error-title {
    font-family: 'Playfair Display', serif;
    color: #6b6964;
    font-size: 1.4rem;
    margin: 1rem 0 0.5rem;
  }
  .pn-error-msg { color: #4e4e4a; font-size: 0.82rem; margin-bottom: 1.5rem; }
  .pn-error-link { color: #e8a838; font-size: 0.8rem; text-decoration: none; }

  /* Article */
  .pn-article {
    animation: pnFadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both;
  }

  .pn-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-bottom: 1.25rem;
  }

  .pn-tag {
    background: rgba(232,168,56,0.1);
    border: 1px solid rgba(232,168,56,0.2);
    color: #a07020;
    font-size: 0.68rem;
    padding: 0.2rem 0.6rem;
    border-radius: 99px;
    letter-spacing: 0.04em;
  }

  .pn-title {
    font-family: 'Playfair Display', serif;
    color: #f0ece4;
    font-size: clamp(2rem, 5vw, 3rem);
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.02em;
    margin: 0 0 1rem;
  }

  .pn-meta {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: #6b6964;
    font-size: 0.76rem;
    margin-bottom: 1.75rem;
  }

  .pn-meta strong { color: #9a9690; }
  .pn-meta-sep { color: #3e3e3a; }

  .pn-rule {
    height: 1px;
    background: linear-gradient(to right, #272724, transparent);
    margin-bottom: 2rem;
  }

  .pn-body { display: flex; flex-direction: column; gap: 0; }

  .pn-para {
    color: #b8b4ac;
    font-size: 0.95rem;
    line-height: 1.9;
    margin: 0 0 0.75em;
    font-family: 'DM Mono', monospace;
  }

  .pn-blank-line { height: 0.75em; }

  .pn-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 4rem;
    padding-top: 1.5rem;
    border-top: 1px solid #1e1e1c;
    color: #4e4e4a;
    font-size: 0.72rem;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .pn-footer-cta {
    color: #e8a838;
    text-decoration: none;
    transition: opacity 0.15s;
  }
  .pn-footer-cta:hover { opacity: 0.75; }

  @media (max-width: 600px) {
    .pn-nav { padding: 1rem 1.25rem; }
    .pn-content { padding: 2.5rem 1.25rem 4rem; }
  }
`;
