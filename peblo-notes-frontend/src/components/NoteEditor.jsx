// src/components/NoteEditor.jsx

import { useState, useEffect, useRef, useCallback } from "react";
import { notesApi } from "../utils/api";

const AUTOSAVE_DELAY = 1200; // ms — fast enough to feel live, slow enough to batch

export default function NoteEditor({
  noteId,
  onNoteUpdated,
  onGenerateSummary,
}) {
  const [note, setNote] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState([]);
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | error
  const [insights, setInsights] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  //   const [wordCount, setWordCount] = useState(0);

  const debounceRef = useRef(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Load note when noteId changes
  useEffect(() => {
    async function loadNote(id) {
      setSaveState("idle");
      setInsights(null);
      setAiError("");

      // Clean up local editor states if no note is selected
      if (!id) {
        setNote(null);
        return;
      }

      try {
        const data = await notesApi.get(id);
        if (!isMounted.current) return;
        const n = data.note;
        setNote(n);
        setTitle(n.title);
        setContent(n.content);
        setTags(n.tags ?? []);
        // Load persisted AI insights if available
        if (n.aiInsights) {
          try {
            setInsights(JSON.parse(n.aiInsights));
          } catch {
            /* no-op */
          }
        }
      } catch (err) {
        console.error("Failed to load note:", err);
      }
    }

    loadNote(noteId);
  }, [noteId]);

  // Word count
  // Derived State: Word count calculated instantly on every render pass (No effect needed!)
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

  // Debounced auto-save triggered whenever title/content/tags change
  const scheduleAutosave = useCallback(
    (newTitle, newContent, newTags) => {
      clearTimeout(debounceRef.current);
      setSaveState("idle");

      debounceRef.current = setTimeout(async () => {
        if (!noteId) return;
        setSaveState("saving");
        try {
          const updated = await notesApi.update(noteId, {
            title: newTitle,
            content: newContent,
            tags: newTags,
          });
          if (!isMounted.current) return;
          setSaveState("saved");
          onNoteUpdated?.(updated.note); // bubble up to refresh the list
          // Fade "saved" back to idle after 2.5s
          setTimeout(() => {
            if (isMounted.current) setSaveState("idle");
          }, 2500);
        } catch {
          if (!isMounted.current) return;
          setSaveState("error");
        }
      }, AUTOSAVE_DELAY);
    },
    [noteId, onNoteUpdated],
  );

  function handleTitleChange(e) {
    setTitle(e.target.value);
    scheduleAutosave(e.target.value, content, tags);
  }

  function handleContentChange(e) {
    setContent(e.target.value);
    scheduleAutosave(title, e.target.value, tags);
  }

  // Tag input — add tag on Enter or comma
  function handleTagKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag();
    }
    if (e.key === "Backspace" && tagInput === "" && tags.length > 0) {
      const newTags = tags.slice(0, -1);
      setTags(newTags);
      scheduleAutosave(title, content, newTags);
    }
  }

  function addTag() {
    const raw = tagInput.trim().toLowerCase().replace(/,+$/, "");
    if (!raw || tags.includes(raw)) {
      setTagInput("");
      return;
    }
    const newTags = [...tags, raw];
    setTags(newTags);
    setTagInput("");
    scheduleAutosave(title, content, newTags);
  }

  function removeTag(tag) {
    const newTags = tags.filter((t) => t !== tag);
    setTags(newTags);
    scheduleAutosave(title, content, newTags);
  }

  // Toggle public sharing
  async function handleToggleShare() {
    if (!note) return;
    try {
      const updated = await notesApi.update(noteId, {
        isPublic: !note.isPublic,
      });
      setNote(updated.note);
      onNoteUpdated?.(updated.note);
    } catch (err) {
      console.error("Share toggle failed:", err);
    }
  }

  // Copy share link
  function handleCopyLink() {
    if (!note?.shareId) return;
    const url = `${window.location.origin}/shared/${note.shareId}`;
    navigator.clipboard.writeText(url).catch(() => {});
  }

  // AI summary
  async function handleGenerateSummary() {
    setAiLoading(true);
    setAiError("");
    try {
      const data = await notesApi.generateSummary(noteId);
      setInsights(data.insights);
      onNoteUpdated?.(data.note);
      onGenerateSummary?.();
    } catch (err) {
      setAiError(err.message || "AI generation failed.");
    } finally {
      setAiLoading(false);
    }
  }

  // ── Empty state ──
  if (!noteId) {
    return (
      <div className="ne-empty-state">
        <div className="ne-empty-inner">
          <div className="ne-empty-glyph">✦</div>
          <p className="ne-empty-heading">No note selected</p>
          <p className="ne-empty-sub">
            Choose a note from the list, or create a new one.
          </p>
        </div>
        <style>{neStyles}</style>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="ne-empty-state">
        <div className="ne-spinner-lg" />
        <style>{neStyles}</style>
      </div>
    );
  }

  return (
    <div className="ne-shell">
      {/* ── Toolbar ── */}
      <div className="ne-toolbar">
        <div className="ne-save-indicator" data-state={saveState}>
          {saveState === "saving" && (
            <>
              <span className="ne-save-dot" />
              Saving…
            </>
          )}
          {saveState === "saved" && (
            <>
              <span className="ne-save-dot ne-save-dot--ok" />
              Saved
            </>
          )}
          {saveState === "error" && (
            <>
              <span className="ne-save-dot ne-save-dot--err" />
              Save failed
            </>
          )}
        </div>

        <div className="ne-toolbar-right">
          <span className="ne-wordcount">
            {wordCount} {wordCount === 1 ? "word" : "words"}
          </span>

          {/* Share toggle */}
          <button
            className={`ne-tool-btn ${note.isPublic ? "ne-tool-btn--active" : ""}`}
            onClick={handleToggleShare}
            title={
              note.isPublic
                ? "Note is public — click to make private"
                : "Make note public"
            }
          >
            <LinkIcon />
            {note.isPublic ? "Shared" : "Share"}
          </button>

          {note.isPublic && note.shareId && (
            <button
              className="ne-tool-btn"
              onClick={handleCopyLink}
              title="Copy share link"
            >
              <CopyIcon />
            </button>
          )}

          {/* AI summary */}
          <button
            className="ne-ai-btn"
            onClick={handleGenerateSummary}
            disabled={aiLoading}
            title="Generate AI summary"
          >
            {aiLoading ? <span className="ne-ai-spinner" /> : <SparkleIcon />}
            {aiLoading ? "Analyzing…" : "AI Summary"}
          </button>
        </div>
      </div>

      {/* ── Editor body ── */}
      <div className="ne-body">
        {/* Title */}
        <input
          type="text"
          className="ne-title-input"
          placeholder="Note title…"
          value={title}
          onChange={handleTitleChange}
          maxLength={200}
        />

        {/* Tags */}
        <div className="ne-tags-wrap">
          {tags.map((tag) => (
            <span key={tag} className="ne-tag">
              {tag}
              <button className="ne-tag-remove" onClick={() => removeTag(tag)}>
                ✕
              </button>
            </span>
          ))}
          <input
            type="text"
            className="ne-tag-input"
            placeholder={tags.length === 0 ? "Add tags… (Enter or comma)" : ""}
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            onBlur={addTag}
          />
        </div>

        {/* Content */}
        <textarea
          className="ne-content"
          placeholder="Start writing…"
          value={content}
          onChange={handleContentChange}
          spellCheck
        />
      </div>

      {/* ── AI Insights panel ── */}
      {(insights || aiError) && (
        <div className="ne-insights">
          <div className="ne-insights-header">
            <SparkleIcon />
            <span>AI Insights</span>
            <button
              className="ne-insights-close"
              onClick={() => {
                setInsights(null);
                setAiError("");
              }}
            >
              ✕
            </button>
          </div>

          {aiError && <p className="ne-insights-error">{aiError}</p>}

          {insights && !aiError && (
            <>
              {insights.suggested_title && (
                <div className="ne-insight-block">
                  <span className="ne-insight-label">Suggested title</span>
                  <p className="ne-insight-text">{insights.suggested_title}</p>
                </div>
              )}

              {insights.summary && (
                <div className="ne-insight-block">
                  <span className="ne-insight-label">Summary</span>
                  <p className="ne-insight-text">{insights.summary}</p>
                </div>
              )}

              {insights.action_items?.length > 0 && (
                <div className="ne-insight-block">
                  <span className="ne-insight-label">Action items</span>
                  <ul className="ne-insight-list">
                    {insights.action_items.map((item, i) => (
                      <li key={i} className="ne-insight-item">
                        <span className="ne-insight-bullet">→</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <style>{neStyles}</style>
    </div>
  );
}

function LinkIcon() {
  return (
    <svg
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}
function CopyIcon() {
  return (
    <svg
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}
function SparkleIcon() {
  return (
    <svg
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M12 3l1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z" />
    </svg>
  );
}

const neStyles = `
  /* Empty / loading state */
  .ne-empty-state {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #111110;
    height: 100%;
  }

  .ne-empty-inner { text-align: center; }

  .ne-empty-glyph {
    font-size: 2rem;
    color: #2a2a26;
    margin-bottom: 1rem;
  }

  .ne-empty-heading {
    font-family: 'Playfair Display', serif;
    color: #3e3e3a;
    font-size: 1.1rem;
    margin-bottom: 0.4rem;
  }

  .ne-empty-sub {
    color: #3a3a36;
    font-family: 'DM Mono', monospace;
    font-size: 0.75rem;
  }

  .ne-spinner-lg {
    width: 28px;
    height: 28px;
    border: 2px solid #272724;
    border-top-color: #e8a838;
    border-radius: 50%;
    animation: neSpin 0.7s linear infinite;
  }

  @keyframes neSpin { to { transform: rotate(360deg); } }

  /* Shell */
  .ne-shell {
    flex: 1;
    display: flex;
    flex-direction: column;
    height: 100%;
    background: #111110;
    overflow: hidden;
    font-family: 'DM Mono', monospace;
    min-width: 0;
  }

  /* Toolbar */
  .ne-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.6rem 1.5rem;
    border-bottom: 1px solid #1e1e1c;
    height: 46px;
    flex-shrink: 0;
  }

  .ne-save-indicator {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.7rem;
    color: #4e4e4a;
    letter-spacing: 0.04em;
    min-width: 80px;
  }

  .ne-save-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #e8a838;
    animation: nePulse 0.8s ease-in-out infinite alternate;
  }

  @keyframes nePulse { from { opacity:0.4; } to { opacity:1; } }

  .ne-save-dot--ok  { background: #70c97a; animation: none; }
  .ne-save-dot--err { background: #e87070; animation: none; }

  .ne-toolbar-right {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .ne-wordcount {
    color: #3e3e3a;
    font-size: 0.68rem;
    letter-spacing: 0.04em;
    padding-right: 0.5rem;
  }

  .ne-tool-btn {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    background: none;
    border: 1px solid #272724;
    color: #6b6964;
    font-family: 'DM Mono', monospace;
    font-size: 0.72rem;
    padding: 0.35rem 0.65rem;
    border-radius: 6px;
    cursor: pointer;
    transition: color 0.15s, border-color 0.15s, background 0.15s;
    letter-spacing: 0.03em;
  }

  .ne-tool-btn:hover { color: #e2e0db; border-color: #4e4e4a; }

  .ne-tool-btn--active {
    color: #70c97a;
    border-color: rgba(112,201,122,0.3);
    background: rgba(112,201,122,0.08);
  }

  .ne-ai-btn {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    background: rgba(232,168,56,0.1);
    border: 1px solid rgba(232,168,56,0.25);
    color: #e8a838;
    font-family: 'DM Mono', monospace;
    font-size: 0.72rem;
    padding: 0.38rem 0.75rem;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.15s, opacity 0.15s;
    letter-spacing: 0.03em;
  }

  .ne-ai-btn:hover:not(:disabled) { background: rgba(232,168,56,0.18); }
  .ne-ai-btn:disabled { opacity: 0.5; cursor: not-allowed; }

  .ne-ai-spinner {
    width: 12px;
    height: 12px;
    border: 1.5px solid rgba(232,168,56,0.3);
    border-top-color: #e8a838;
    border-radius: 50%;
    animation: neSpin 0.7s linear infinite;
    display: inline-block;
  }

  /* Editor body */
  .ne-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    padding: 2rem 3rem 2rem;
    gap: 0;
  }

  .ne-body::-webkit-scrollbar { width: 5px; }
  .ne-body::-webkit-scrollbar-thumb { background: #272724; border-radius: 99px; }

  /* Title */
  .ne-title-input {
    background: none;
    border: none;
    outline: none;
    font-family: 'Playfair Display', serif;
    font-size: 2rem;
    font-weight: 700;
    color: #f0ece4;
    width: 100%;
    padding: 0;
    margin-bottom: 0.9rem;
    line-height: 1.2;
    letter-spacing: -0.01em;
  }

  .ne-title-input::placeholder { color: #2a2a26; }

  /* Tags */
  .ne-tags-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    align-items: center;
    padding: 0.5rem 0 0.85rem;
    border-bottom: 1px solid #1e1e1c;
    margin-bottom: 1.5rem;
    min-height: 34px;
  }

  .ne-tag {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    background: rgba(232,168,56,0.1);
    border: 1px solid rgba(232,168,56,0.2);
    color: #a07020;
    font-size: 0.7rem;
    padding: 0.2rem 0.55rem;
    border-radius: 99px;
    animation: neTagIn 0.15s ease;
  }

  @keyframes neTagIn { from { opacity:0; transform:scale(0.85); } to { opacity:1; transform:scale(1); } }

  .ne-tag-remove {
    background: none;
    border: none;
    color: #a07020;
    font-size: 0.55rem;
    cursor: pointer;
    padding: 0;
    opacity: 0.6;
    transition: opacity 0.15s;
    line-height: 1;
  }

  .ne-tag-remove:hover { opacity: 1; }

  .ne-tag-input {
    background: none;
    border: none;
    outline: none;
    color: #6b6964;
    font-family: 'DM Mono', monospace;
    font-size: 0.75rem;
    min-width: 140px;
    flex: 1;
  }

  .ne-tag-input::placeholder { color: #3a3a36; }

  /* Content textarea */
  .ne-content {
    flex: 1;
    background: none;
    border: none;
    outline: none;
    color: #c8c4bc;
    font-family: 'DM Mono', monospace;
    font-size: 0.88rem;
    line-height: 1.85;
    resize: none;
    width: 100%;
    min-height: 400px;
    letter-spacing: 0.01em;
  }

  .ne-content::placeholder { color: #2a2a26; }

  /* AI Insights panel */
  .ne-insights {
    width: 300px;
    min-width: 300px;
    border-left: 1px solid #1e1e1c;
    background: #141412;
    display: flex;
    flex-direction: column;
    gap: 0;
    overflow-y: auto;
    animation: neInsightsIn 0.3s cubic-bezier(0.16,1,0.3,1);
  }

  @keyframes neInsightsIn {
    from { opacity:0; transform:translateX(20px); }
    to   { opacity:1; transform:translateX(0); }
  }

  .ne-insights::-webkit-scrollbar { width: 4px; }
  .ne-insights::-webkit-scrollbar-thumb { background: #272724; border-radius: 99px; }

  .ne-insights-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.9rem 1rem;
    border-bottom: 1px solid #1e1e1c;
    color: #e8a838;
    font-size: 0.75rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    font-family: 'DM Mono', monospace;
    position: sticky;
    top: 0;
    background: #141412;
    z-index: 1;
  }

  .ne-insights-header span { flex: 1; }

  .ne-insights-close {
    background: none;
    border: none;
    color: #4e4e4a;
    font-size: 0.7rem;
    cursor: pointer;
    padding: 0.2rem;
    transition: color 0.15s;
  }

  .ne-insights-close:hover { color: #e2e0db; }

  .ne-insights-error {
    color: #e87070;
    font-family: 'DM Mono', monospace;
    font-size: 0.75rem;
    padding: 1rem;
    line-height: 1.5;
  }

  .ne-insight-block {
    padding: 1rem;
    border-bottom: 1px solid #1e1e1c;
  }

  .ne-insight-label {
    display: block;
    font-size: 0.62rem;
    color: #4e4e4a;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 0.5rem;
  }

  .ne-insight-text {
    color: #b0ac a6;
    font-family: 'DM Mono', monospace;
    font-size: 0.78rem;
    line-height: 1.6;
    color: #a0a09a;
  }

  .ne-insight-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .ne-insight-item {
    display: flex;
    gap: 0.5rem;
    color: #a0a09a;
    font-family: 'DM Mono', monospace;
    font-size: 0.77rem;
    line-height: 1.5;
  }

  .ne-insight-bullet {
    color: #e8a838;
    flex-shrink: 0;
    margin-top: 0.05rem;
  }

  /* Responsive: stack insights below editor on narrow screens */
  @media (max-width: 900px) {
    .ne-insights {
      width: 100%;
      min-width: 0;
      border-left: none;
      border-top: 1px solid #1e1e1c;
      max-height: 280px;
    }
  }
`;
