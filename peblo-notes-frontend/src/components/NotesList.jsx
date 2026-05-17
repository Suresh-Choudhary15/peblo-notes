// src/components/NotesList.jsx

import { useState, useEffect, useRef, useCallback } from "react";
import { notesApi } from "../utils/api";

export default function NotesList({
  selectedId,
  onSelect,
  onNewNote,
  refreshTrigger,
}) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [error, setError] = useState("");
  const debounceRef = useRef(null);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await notesApi.list({
        search: search || undefined,
        tags: tagFilter || undefined,
        sort: "updated",
        archived: "false",
      });
      setNotes(data.notes ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, tagFilter]); // Re-create only if search input or tag filter changes

  // Fetch notes whenever search/tag/refreshTrigger changes
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchNotes(), search ? 350 : 0);
    return () => clearTimeout(debounceRef.current);
  }, [search, tagFilter, refreshTrigger, fetchNotes]);

  function formatTime(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diff = now - d;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }

  // Collect all unique tags from loaded notes for the filter chips
  const allTags = [...new Set(notes.flatMap((n) => n.tags))].sort();

  return (
    <div className="nl-shell">
      {/* Header */}
      <div className="nl-header">
        <h2 className="nl-title">Notes</h2>
        <button
          className="nl-new-btn"
          onClick={onNewNote}
          title="New note (Ctrl+N)"
        >
          <PlusIcon />
        </button>
      </div>

      {/* Search */}
      <div className="nl-search-wrap">
        <SearchIcon />
        <input
          type="text"
          className="nl-search"
          placeholder="Search notes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className="nl-search-clear" onClick={() => setSearch("")}>
            ✕
          </button>
        )}
      </div>

      {/* Tag filter chips */}
      {allTags.length > 0 && (
        <div className="nl-tags-row">
          <button
            className={`nl-tag-chip ${tagFilter === "" ? "nl-tag-chip--active" : ""}`}
            onClick={() => setTagFilter("")}
          >
            all
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              className={`nl-tag-chip ${tagFilter === tag ? "nl-tag-chip--active" : ""}`}
              onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* List */}
      <div className="nl-list">
        {loading && (
          <div className="nl-state">
            <div className="nl-spinner" />
          </div>
        )}

        {!loading && error && (
          <div className="nl-state nl-state--error">{error}</div>
        )}

        {!loading && !error && notes.length === 0 && (
          <div className="nl-empty">
            <span className="nl-empty-icon">✦</span>
            <span>
              {search || tagFilter
                ? "No notes match your filter."
                : "No notes yet. Create one!"}
            </span>
          </div>
        )}

        {!loading &&
          notes.map((note, i) => (
            <button
              key={note.id}
              className={`nl-item ${selectedId === note.id ? "nl-item--active" : ""}`}
              onClick={() => onSelect(note.id)}
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className="nl-item-header">
                <span className="nl-item-title">
                  {note.title || <em className="nl-item-untitled">Untitled</em>}
                </span>
                <span className="nl-item-time">
                  {formatTime(note.updatedAt)}
                </span>
              </div>

              {note.tags.length > 0 && (
                <div className="nl-item-tags">
                  {note.tags.slice(0, 3).map((t) => (
                    <span key={t} className="nl-item-tag">
                      {t}
                    </span>
                  ))}
                  {note.tags.length > 3 && (
                    <span className="nl-item-tag nl-item-tag--more">
                      +{note.tags.length - 3}
                    </span>
                  )}
                </div>
              )}

              {note.isPublic && <span className="nl-item-public">shared</span>}
            </button>
          ))}
      </div>

      <style>{nlStyles}</style>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

const nlStyles = `
  .nl-shell {
    width: 260px;
    min-width: 260px;
    height: 100%;
    background: #161614;
    border-right: 1px solid #272724;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .nl-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1.1rem 1rem 0.75rem;
    border-bottom: 1px solid #272724;
  }

  .nl-title {
    font-family: 'Playfair Display', serif;
    color: #e2e0db;
    font-size: 1rem;
    font-weight: 700;
  }

  .nl-new-btn {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    background: rgba(232,168,56,0.12);
    border: 1px solid rgba(232,168,56,0.25);
    color: #e8a838;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.15s, transform 0.1s;
  }

  .nl-new-btn:hover { background: rgba(232,168,56,0.22); transform: scale(1.08); }
  .nl-new-btn:active { transform: scale(0.95); }

  /* Search */
  .nl-search-wrap {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0.65rem 0.75rem 0;
    background: #111110;
    border: 1px solid #272724;
    border-radius: 8px;
    padding: 0.5rem 0.65rem;
    color: #6b6964;
  }

  .nl-search {
    flex: 1;
    background: none;
    border: none;
    outline: none;
    color: #e2e0db;
    font-family: 'DM Mono', monospace;
    font-size: 0.78rem;
    min-width: 0;
  }

  .nl-search::placeholder { color: #3e3e3a; }

  .nl-search-clear {
    background: none;
    border: none;
    color: #6b6964;
    font-size: 0.65rem;
    cursor: pointer;
    padding: 0 0.1rem;
    transition: color 0.15s;
  }

  .nl-search-clear:hover { color: #e2e0db; }

  /* Tag chips */
  .nl-tags-row {
    display: flex;
    gap: 0.3rem;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding: 0.55rem 0.75rem 0;
    scrollbar-width: none;
  }
  .nl-tags-row::-webkit-scrollbar { display: none; }

  .nl-tag-chip {
    background: none;
    border: 1px solid #272724;
    color: #6b6964;
    font-family: 'DM Mono', monospace;
    font-size: 0.65rem;
    padding: 0.2rem 0.5rem;
    border-radius: 99px;
    cursor: pointer;
    white-space: nowrap;
    transition: color 0.15s, border-color 0.15s, background 0.15s;
  }

  .nl-tag-chip:hover { color: #e2e0db; border-color: #4e4e4a; }

  .nl-tag-chip--active {
    background: rgba(232,168,56,0.12);
    border-color: rgba(232,168,56,0.35);
    color: #e8a838;
  }

  /* List */
  .nl-list {
    flex: 1;
    overflow-y: auto;
    padding: 0.5rem 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .nl-list::-webkit-scrollbar { width: 4px; }
  .nl-list::-webkit-scrollbar-thumb { background: #272724; border-radius: 99px; }

  .nl-state {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2.5rem 1rem;
    color: #6b6964;
    font-size: 0.75rem;
  }

  .nl-state--error { color: #e87070; }

  .nl-spinner {
    width: 18px;
    height: 18px;
    border: 2px solid #272724;
    border-top-color: #e8a838;
    border-radius: 50%;
    animation: nlSpin 0.7s linear infinite;
  }

  @keyframes nlSpin { to { transform: rotate(360deg); } }

  .nl-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.65rem;
    padding: 3rem 1rem;
    color: #4e4e4a;
    font-size: 0.75rem;
    text-align: center;
    line-height: 1.5;
  }

  .nl-empty-icon { font-size: 1.2rem; color: #3a3a36; }

  /* Note item */
  .nl-item {
    width: 100%;
    text-align: left;
    background: none;
    border: 1px solid transparent;
    border-radius: 8px;
    padding: 0.65rem 0.7rem;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
    position: relative;
    animation: nlItemIn 0.25s ease both;
  }

  @keyframes nlItemIn {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .nl-item:hover { background: rgba(255,255,255,0.03); border-color: #272724; }

  .nl-item--active {
    background: rgba(232,168,56,0.07);
    border-color: rgba(232,168,56,0.2);
  }

  .nl-item-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.35rem;
  }

  .nl-item-title {
    font-family: 'DM Mono', monospace;
    color: #e2e0db;
    font-size: 0.8rem;
    line-height: 1.35;
    flex: 1;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .nl-item--active .nl-item-title { color: #f0ece4; }

  .nl-item-untitled { color: #4e4e4a; font-style: italic; }

  .nl-item-time {
    color: #4e4e4a;
    font-size: 0.62rem;
    white-space: nowrap;
    padding-top: 0.05rem;
    flex-shrink: 0;
  }

  .nl-item-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    margin-top: 0.25rem;
  }

  .nl-item-tag {
    background: rgba(255,255,255,0.05);
    color: #6b6964;
    font-size: 0.6rem;
    padding: 0.15rem 0.4rem;
    border-radius: 99px;
    letter-spacing: 0.03em;
  }

  .nl-item-tag--more { color: #4e4e4a; }

  .nl-item--active .nl-item-tag {
    background: rgba(232,168,56,0.1);
    color: #a07020;
  }

  .nl-item-public {
    position: absolute;
    top: 0.45rem;
    right: 0.5rem;
    font-size: 0.55rem;
    color: #70c97a;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    background: rgba(112,201,122,0.1);
    padding: 0.1rem 0.35rem;
    border-radius: 99px;
  }
`;
