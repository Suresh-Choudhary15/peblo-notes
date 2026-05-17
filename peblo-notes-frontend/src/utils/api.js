// src/utils/api.js

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

/**
 * Retrieves the stored JWT from localStorage.
 */
function getToken() {
  return localStorage.getItem("peblo_token");
}

/**
 * Core fetch wrapper. Automatically:
 *  - Prefixes the base URL
 *  - Attaches Content-Type: application/json
 *  - Attaches the Bearer token if one exists
 *  - Parses JSON responses
 *  - Throws a structured error on non-2xx responses
 *
 * @param {string} path     - e.g. '/notes' or '/auth/login'
 * @param {RequestInit} options
 * @returns {Promise<any>}  - Parsed JSON body
 */
async function request(path, options = {}) {
  const token = getToken();

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Throw a structured error so callers can read error.message and error.code
    const err = new Error(data.message || "An unexpected error occurred.");
    err.code = data.error || "UNKNOWN_ERROR";
    err.status = response.status;
    throw err;
  }

  return data;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export const authApi = {
  signup: (body) =>
    request("/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  login: (body) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
};

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------
export const notesApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== ""),
      ),
    ).toString();
    return request(`/notes${qs ? `?${qs}` : ""}`);
  },
  get: (id) => request(`/notes/${id}`),
  create: (body) =>
    request("/notes", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) =>
    request(`/notes/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  generateSummary: (id) =>
    request(`/notes/${id}/generate-summary`, { method: "POST" }),
};

// ---------------------------------------------------------------------------
// Public shared notes (no auth required — token omitted automatically)
// ---------------------------------------------------------------------------
export const sharedApi = {
  get: (shareId) => request(`/shared/${shareId}`),
};

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
export const dashboardApi = {
  insights: () => request("/dashboard/insights"),
};

// ---------------------------------------------------------------------------
// Token helpers — used by AuthContext
// ---------------------------------------------------------------------------
export const tokenStore = {
  save: (token) => localStorage.setItem("peblo_token", token),
  clear: () => localStorage.removeItem("peblo_token"),
  get: () => localStorage.getItem("peblo_token"),
  exists: () => Boolean(localStorage.getItem("peblo_token")),
};
