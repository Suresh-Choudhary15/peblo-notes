// src/layouts/DashboardLayout.jsx

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const NAV = [
  { path: "/", icon: <EditIcon />, label: "Workspace" },
  { path: "/dashboard", icon: <ChartIcon />, label: "Insights" },
];

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="dl-shell">
      <aside className={`dl-rail ${collapsed ? "dl-rail--collapsed" : ""}`}>
        {/* Brand */}
        <div className="dl-brand">
          <span className="dl-brand-dot" />
          {!collapsed && <span className="dl-brand-name">Peblo</span>}
        </div>

        {/* Nav */}
        <nav className="dl-nav">
          {NAV.map(({ path, icon, label }) => {
            const active = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`dl-nav-item ${active ? "dl-nav-item--active" : ""}`}
                title={collapsed ? label : undefined}
              >
                <span className="dl-nav-icon">{icon}</span>
                {!collapsed && <span className="dl-nav-label">{label}</span>}
                {active && <span className="dl-nav-pip" />}
              </Link>
            );
          })}
        </nav>

        {/* Footer controls */}
        <div className="dl-rail-footer">
          {/* Dark mode toggle */}
          <button
            className="dl-theme-btn"
            onClick={toggle}
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            {!collapsed && (
              <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            )}
          </button>

          <button
            className="dl-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "Expand" : "Collapse"}
          >
            {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </button>

          <div className="dl-user">
            <div className="dl-avatar" title={user?.name}>
              {user?.name?.[0]?.toUpperCase() ?? "?"}
            </div>
            {!collapsed && (
              <div className="dl-user-info">
                <span className="dl-user-name">{user?.name}</span>
                <span className="dl-user-email">{user?.email}</span>
              </div>
            )}
          </div>

          <button
            className="dl-logout-btn"
            onClick={handleLogout}
            title="Sign out"
          >
            <LogoutIcon />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      <main className="dl-main">{children}</main>

      <style>{dlStyles}</style>
    </div>
  );
}

// Icons
function EditIcon() {
  return (
    <svg
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function ChartIcon() {
  return (
    <svg
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}
function ChevronLeftIcon() {
  return (
    <svg
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
function ChevronRightIcon() {
  return (
    <svg
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
function LogoutIcon() {
  return (
    <svg
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}
function SunIcon() {
  return (
    <svg
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}
function MoonIcon() {
  return (
    <svg
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

const dlStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Mono:wght@300;400&display=swap');

  .dl-shell {
    display: flex;
    height: 100vh;
    overflow: hidden;
    background: var(--bg);
    font-family: 'DM Mono', monospace;
    transition: background 0.25s ease;
  }

  .dl-rail {
    width: 220px;
    min-width: 220px;
    background: var(--rail-bg);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    padding: 1.25rem 0.75rem;
    gap: 0.25rem;
    transition: width 0.25s ease, min-width 0.25s ease, background 0.25s ease;
    overflow: hidden;
  }

  .dl-rail--collapsed { width: 60px; min-width: 60px; }

  .dl-brand {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.25rem 0.5rem 1.25rem;
    border-bottom: 1px solid var(--border);
    margin-bottom: 0.75rem;
  }

  .dl-brand-dot {
    width: 8px; height: 8px; min-width: 8px;
    border-radius: 50%;
    background: var(--amber);
    box-shadow: 0 0 8px var(--amber);
    animation: brandPulse 2.4s ease-in-out infinite;
  }

  @keyframes brandPulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

  .dl-brand-name {
    font-family: 'Playfair Display', serif;
    color: var(--text);
    font-size: 1.05rem;
    font-weight: 700;
    white-space: nowrap;
  }

  .dl-nav { display:flex; flex-direction:column; gap:0.2rem; flex:1; }

  .dl-nav-item {
    display:flex; align-items:center; gap:0.65rem;
    padding: 0.6rem 0.6rem;
    border-radius: var(--radius);
    color: var(--text-muted);
    text-decoration: none;
    font-size: 0.78rem;
    letter-spacing: 0.04em;
    position: relative;
    transition: color 0.15s, background 0.15s;
    white-space: nowrap;
  }
  .dl-nav-item:hover { color:var(--text); background:var(--hover-bg); }
  .dl-nav-item--active { color:var(--amber); background:var(--amber-dim); }
  .dl-nav-icon { display:flex; align-items:center; min-width:15px; }
  .dl-nav-label { flex:1; }
  .dl-nav-pip {
    position:absolute; right:-0.75rem; top:50%; transform:translateY(-50%);
    width:3px; height:18px; background:var(--amber);
    border-radius:99px 0 0 99px;
  }

  .dl-rail-footer {
    display:flex; flex-direction:column; gap:0.4rem;
    padding-top:0.75rem;
    border-top:1px solid var(--border);
  }

  .dl-theme-btn {
    display:flex; align-items:center; gap:0.5rem;
    background:none; border:1px solid var(--border);
    color:var(--text-muted); font-family:'DM Mono',monospace;
    font-size:0.75rem; padding:0.45rem 0.55rem;
    border-radius:var(--radius); cursor:pointer;
    transition:color 0.15s,border-color 0.15s,background 0.15s;
    white-space:nowrap; letter-spacing:0.03em; width:100%;
  }
  .dl-theme-btn:hover { color:var(--amber); border-color:var(--amber-border); background:var(--amber-dim); }

  .dl-collapse-btn {
    display:flex; align-items:center; justify-content:center;
    background:none; border:1px solid var(--border);
    color:var(--text-muted); border-radius:var(--radius);
    padding:0.45rem; cursor:pointer;
    transition:color 0.15s,border-color 0.15s;
    align-self:flex-end;
  }
  .dl-collapse-btn:hover { color:var(--text); border-color:var(--text-muted); }

  .dl-user {
    display:flex; align-items:center; gap:0.6rem;
    padding:0.35rem 0.25rem; overflow:hidden;
  }

  .dl-avatar {
    width:30px; height:30px; min-width:30px;
    border-radius:50%;
    background:var(--amber-dim); border:1px solid var(--amber-border);
    color:var(--amber); display:flex; align-items:center;
    justify-content:center; font-size:0.72rem;
  }

  .dl-user-info { display:flex; flex-direction:column; overflow:hidden; min-width:0; }
  .dl-user-name { color:var(--text); font-size:0.75rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .dl-user-email { color:var(--text-muted); font-size:0.65rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

  .dl-logout-btn {
    display:flex; align-items:center; gap:0.5rem;
    background:none; border:none; color:var(--text-muted);
    font-family:'DM Mono',monospace; font-size:0.75rem;
    cursor:pointer; padding:0.45rem 0.5rem;
    border-radius:var(--radius);
    transition:color 0.15s,background 0.15s;
    white-space:nowrap; letter-spacing:0.03em; width:100%;
  }
  .dl-logout-btn:hover { color:var(--error); background:rgba(232,112,112,0.07); }

  .dl-main { flex:1; overflow:hidden; display:flex; transition:background 0.25s ease; }
`;
