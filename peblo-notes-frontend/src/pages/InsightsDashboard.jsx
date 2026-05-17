// src/pages/InsightsDashboard.jsx

import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { dashboardApi } from "../utils/api";

export default function InsightsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardApi
      .insights()
      .then(setData)
      .catch((err) => setError(err.message || "Failed to load insights."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <div className="id-shell">
        {loading && (
          <div className="id-loading">
            <div className="id-spinner" />
            <span>Loading insights…</span>
          </div>
        )}

        {!loading && error && <div className="id-error">{error}</div>}

        {!loading && data && <DashboardContent data={data} />}
      </div>
      <style>{idStyles}</style>
    </DashboardLayout>
  );
}

function DashboardContent({ data }) {
  const { overview, recentlyEdited, tags, ai, weeklyActivity } = data;

  const maxCount = Math.max(...weeklyActivity.days.map((d) => d.count), 1);

  function shortDate(iso) {
    return new Date(iso).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }

  function dayLabel(isoDate) {
    return new Date(isoDate + "T00:00:00Z").toLocaleDateString("en-US", {
      weekday: "short",
      timeZone: "UTC",
    });
  }

  return (
    <div className="id-content">
      {/* Page header */}
      <div className="id-page-header">
        <h1 className="id-page-title">Insights</h1>
        <p className="id-page-sub">Your writing activity at a glance</p>
      </div>

      {/* ── Stat cards ── */}
      <div className="id-stat-grid">
        <StatCard
          label="Total notes"
          value={overview.totalNotes}
          sub={`${overview.archivedNotes} archived`}
          glyph="✦"
          delay={0}
        />
        <StatCard
          label="Active notes"
          value={overview.activeNotes}
          sub={`${overview.publicNotes} shared publicly`}
          glyph="◈"
          delay={60}
        />
        <StatCard
          label="Created this week"
          value={overview.createdThisWeek}
          sub="in the last 7 days"
          glyph="◎"
          delay={120}
        />
        <StatCard
          label="AI analyses"
          value={ai.totalAiCalls}
          sub={`${ai.notesWithInsights} notes with insights`}
          glyph="⟡"
          delay={180}
          accent
        />
      </div>

      {/* ── Weekly activity chart ── */}
      <section className="id-section" style={{ animationDelay: "120ms" }}>
        <div className="id-section-header">
          <h2 className="id-section-title">Weekly activity</h2>
          <span className="id-section-badge">
            {weeklyActivity.totalEdits} edits · {weeklyActivity.averagePerDay}
            /day avg
          </span>
        </div>

        <div className="id-chart">
          {weeklyActivity.days.map((d, i) => {
            const pct = maxCount === 0 ? 0 : (d.count / maxCount) * 100;
            return (
              <div
                key={d.date}
                className="id-bar-col"
                style={{ animationDelay: `${150 + i * 40}ms` }}
              >
                <span className="id-bar-count">
                  {d.count > 0 ? d.count : ""}
                </span>
                <div className="id-bar-track">
                  <div
                    className="id-bar-fill"
                    style={{ height: `${Math.max(pct, d.count > 0 ? 4 : 0)}%` }}
                  />
                </div>
                <span className="id-bar-label">{dayLabel(d.date)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="id-cols">
        {/* ── Recently edited ── */}
        <section
          className="id-section id-section--grow"
          style={{ animationDelay: "200ms" }}
        >
          <div className="id-section-header">
            <h2 className="id-section-title">Recently edited</h2>
          </div>
          <div className="id-recent-list">
            {recentlyEdited.length === 0 && (
              <p className="id-empty">No notes yet.</p>
            )}
            {recentlyEdited.map((note, i) => (
              <div
                key={note.id}
                className="id-recent-item"
                style={{ animationDelay: `${220 + i * 40}ms` }}
              >
                <div className="id-recent-left">
                  <span className="id-recent-title">
                    {note.title || "Untitled"}
                  </span>
                  <div className="id-recent-tags">
                    {note.tags.slice(0, 3).map((t) => (
                      <span key={t} className="id-recent-tag">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="id-recent-right">
                  {note.hasAiInsights && (
                    <span className="id-ai-badge">AI ✦</span>
                  )}
                  <span className="id-recent-time">
                    {shortDate(note.updatedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Most-used tags ── */}
        <section
          className="id-section id-section--tags"
          style={{ animationDelay: "240ms" }}
        >
          <div className="id-section-header">
            <h2 className="id-section-title">Top tags</h2>
            <span className="id-section-badge">{tags.unique} unique</span>
          </div>

          {tags.mostUsed.length === 0 && (
            <p className="id-empty">No tags yet.</p>
          )}

          <div className="id-tag-list">
            {tags.mostUsed.map((t, i) => {
              const maxTagCount = tags.mostUsed[0]?.count || 1;
              const pct = (t.count / maxTagCount) * 100;
              return (
                <div
                  key={t.tag}
                  className="id-tag-row"
                  style={{ animationDelay: `${260 + i * 35}ms` }}
                >
                  <span className="id-tag-name">{t.tag}</span>
                  <div className="id-tag-bar-track">
                    <div
                      className="id-tag-bar-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="id-tag-count">{t.count}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* ── AI insights preview ── */}
      {ai.latestInsight && (
        <section
          className="id-section id-ai-section"
          style={{ animationDelay: "280ms" }}
        >
          <div className="id-section-header">
            <h2 className="id-section-title">
              <span className="id-ai-sparkle">⟡</span> Latest AI insight
            </h2>
            <span className="id-section-badge">
              {ai.latestInsight.noteTitle}
            </span>
          </div>

          <div className="id-ai-grid">
            {ai.latestInsight.summary && (
              <div className="id-ai-block">
                <span className="id-ai-label">Summary</span>
                <p className="id-ai-text">{ai.latestInsight.summary}</p>
              </div>
            )}

            {ai.latestInsight.action_items?.length > 0 && (
              <div className="id-ai-block">
                <span className="id-ai-label">Action items</span>
                <ul className="id-ai-items">
                  {ai.latestInsight.action_items.map((item, i) => (
                    <li key={i} className="id-ai-item">
                      <span className="id-ai-bullet">→</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, glyph, delay, accent }) {
  return (
    <div
      className={`id-stat-card ${accent ? "id-stat-card--accent" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="id-stat-glyph">{glyph}</span>
      <span className="id-stat-value">{value}</span>
      <span className="id-stat-label">{label}</span>
      <span className="id-stat-sub">{sub}</span>
    </div>
  );
}

const idStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Mono:wght@300;400&display=swap');

  .id-shell {
    flex: 1;
    height: 100%;
    overflow-y: auto;
    background: var(--bg);
    transition: background 0.25s;
  }

  .id-shell::-webkit-scrollbar { width: 5px; }
  .id-shell::-webkit-scrollbar-thumb { background: var(--border); border-radius: 99px; }

  .id-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    min-height: 100vh;
    color: var(--text-muted);
    font-family: 'DM Mono', monospace;
    font-size: 0.78rem;
  }

  .id-spinner {
    width: 24px; height: 24px;
    border: 2px solid var(--border);
    border-top-color: var(--amber);
    border-radius: 50%;
    animation: idSpin 0.7s linear infinite;
  }

  @keyframes idSpin { to { transform: rotate(360deg); } }

  .id-error {
    padding: 2rem;
    color: var(--error);
    font-family: 'DM Mono', monospace;
    font-size: 0.82rem;
  }

  .id-content {
    max-width: 1000px;
    margin: 0 auto;
    padding: 2.5rem 2rem 4rem;
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
  }

  /* Page header */
  .id-page-header { animation: idUp 0.4s ease both; }

  @keyframes idUp {
    from { opacity:0; transform:translateY(10px); }
    to   { opacity:1; transform:translateY(0); }
  }

  .id-page-title {
    font-family: 'Playfair Display', serif;
    color: var(--text-title);
    font-size: 2rem;
    font-weight: 700;
    margin: 0 0 0.25rem;
  }

  .id-page-sub { color: var(--text-muted); font-size: 0.78rem; margin: 0; }

  /* Stat grid */
  .id-stat-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
  }

  @media (max-width: 860px) { .id-stat-grid { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 480px) { .id-stat-grid { grid-template-columns: 1fr; } }

  .id-stat-card {
    background: var(--rail-bg);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    position: relative;
    overflow: hidden;
    animation: idUp 0.4s ease both;
    transition: background 0.25s, border-color 0.15s;
  }

  .id-stat-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(to right, var(--border), transparent);
  }

  .id-stat-card--accent::before {
    background: linear-gradient(to right, var(--amber), transparent);
  }

  .id-stat-card--accent {
    background: var(--amber-dim);
    border-color: var(--amber-border);
  }

  .id-stat-glyph {
    color: var(--text-faint);
    font-size: 0.85rem;
    margin-bottom: 0.35rem;
  }

  .id-stat-card--accent .id-stat-glyph { color: var(--amber); }

  .id-stat-value {
    font-family: 'Playfair Display', serif;
    font-size: 2.2rem;
    font-weight: 700;
    color: var(--text-title);
    line-height: 1;
  }

  .id-stat-card--accent .id-stat-value { color: var(--amber); }

  .id-stat-label {
    color: var(--text);
    font-size: 0.78rem;
    margin-top: 0.3rem;
    letter-spacing: 0.02em;
  }

  .id-stat-sub { color: var(--text-muted); font-size: 0.68rem; }

  /* Section */
  .id-section {
    background: var(--rail-bg);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1.25rem;
    animation: idUp 0.4s ease both;
    transition: background 0.25s;
  }

  .id-section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1.1rem;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .id-section-title {
    font-family: 'Playfair Display', serif;
    color: var(--text);
    font-size: 0.95rem;
    font-weight: 600;
    margin: 0;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .id-section-badge {
    color: var(--text-muted);
    font-size: 0.68rem;
    letter-spacing: 0.04em;
    background: var(--hover-bg);
    border: 1px solid var(--border);
    padding: 0.2rem 0.55rem;
    border-radius: 99px;
  }

  /* Bar chart */
  .id-chart {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
    height: 120px;
  }

  .id-bar-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.3rem;
    height: 100%;
    animation: idUp 0.4s ease both;
  }

  .id-bar-count {
    font-size: 0.6rem;
    color: var(--text-muted);
    min-height: 14px;
    line-height: 1;
  }

  .id-bar-track {
    flex: 1;
    width: 100%;
    background: var(--border-soft);
    border-radius: 4px 4px 2px 2px;
    display: flex;
    align-items: flex-end;
    overflow: hidden;
    min-height: 4px;
  }

  .id-bar-fill {
    width: 100%;
    background: var(--amber);
    border-radius: 4px 4px 2px 2px;
    transition: height 0.6s cubic-bezier(0.34,1.56,0.64,1);
    min-height: 0;
    opacity: 0.85;
  }

  .id-bar-label {
    font-size: 0.6rem;
    color: var(--text-muted);
    letter-spacing: 0.03em;
    text-align: center;
  }

  /* Two-col layout for recent + tags */
  .id-cols {
    display: grid;
    grid-template-columns: 1fr 340px;
    gap: 1rem;
  }

  @media (max-width: 780px) { .id-cols { grid-template-columns: 1fr; } }

  /* Recently edited */
  .id-recent-list { display: flex; flex-direction: column; gap: 0; }

  .id-recent-item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.75rem 0;
    border-bottom: 1px solid var(--border-soft);
    animation: idUp 0.3s ease both;
  }

  .id-recent-item:last-child { border-bottom: none; }

  .id-recent-left { flex: 1; min-width: 0; }

  .id-recent-title {
    display: block;
    color: var(--text);
    font-size: 0.82rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-bottom: 0.3rem;
  }

  .id-recent-tags { display: flex; flex-wrap: wrap; gap: 0.2rem; }

  .id-recent-tag {
    background: var(--hover-bg);
    border: 1px solid var(--border);
    color: var(--text-muted);
    font-size: 0.6rem;
    padding: 0.1rem 0.35rem;
    border-radius: 99px;
  }

  .id-recent-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.3rem;
    flex-shrink: 0;
  }

  .id-ai-badge {
    background: var(--amber-dim);
    border: 1px solid var(--amber-border);
    color: var(--amber);
    font-size: 0.58rem;
    padding: 0.1rem 0.35rem;
    border-radius: 99px;
    letter-spacing: 0.04em;
  }

  .id-recent-time { color: var(--text-muted); font-size: 0.65rem; white-space: nowrap; }

  /* Tag bars */
  .id-tag-list { display: flex; flex-direction: column; gap: 0.65rem; }

  .id-tag-row {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    animation: idUp 0.3s ease both;
  }

  .id-tag-name {
    color: var(--text-muted);
    font-size: 0.72rem;
    min-width: 70px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .id-tag-bar-track {
    flex: 1;
    height: 5px;
    background: var(--border-soft);
    border-radius: 99px;
    overflow: hidden;
  }

  .id-tag-bar-fill {
    height: 100%;
    background: var(--amber);
    border-radius: 99px;
    opacity: 0.7;
    transition: width 0.5s cubic-bezier(0.34,1.2,0.64,1);
  }

  .id-tag-count { color: var(--text-muted); font-size: 0.68rem; min-width: 20px; text-align: right; }

  /* AI section */
  .id-ai-section {
    background: var(--amber-dim);
    border-color: var(--amber-border);
  }

  .id-ai-sparkle { color: var(--amber); }

  .id-ai-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }

  @media (max-width: 600px) { .id-ai-grid { grid-template-columns: 1fr; } }

  .id-ai-block {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0.9rem;
  }

  .id-ai-label {
    display: block;
    font-size: 0.6rem;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.09em;
    margin-bottom: 0.5rem;
  }

  .id-ai-text {
    color: var(--text-editor);
    font-size: 0.78rem;
    line-height: 1.65;
    margin: 0;
  }

  .id-ai-items { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.45rem; }

  .id-ai-item {
    display: flex;
    gap: 0.45rem;
    color: var(--text-editor);
    font-size: 0.77rem;
    line-height: 1.5;
  }

  .id-ai-bullet { color: var(--amber); flex-shrink: 0; }

  .id-empty { color: var(--text-faint); font-size: 0.78rem; padding: 0.5rem 0; }
`;
