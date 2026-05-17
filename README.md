# Peblo Notes — Collaborative AI Notes Workspace

A full-stack, AI-powered notes workspace built for the Peblo Full Stack Developer Challenge.
Users can create and organise notes, generate AI summaries, search and filter, share notes publicly, and track productivity through a live insights dashboard.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Setup & Installation](#setup--installation)
- [Running the Application](#running-the-application)
- [Testing the Application](#testing-the-application)
- [API Reference](#api-reference)
- [Key Design Decisions](#key-design-decisions)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser Client                       │
│          React (Vite) · React Router · DM Mono / Playfair   │
│  Auth Pages → Workspace → Insights Dashboard → Public Note  │
└───────────────────────┬─────────────────────────────────────┘
                        │ HTTP / JSON  (JWT in Authorization header)
┌───────────────────────▼─────────────────────────────────────┐
│                     Express API Server                      │
│             Node.js · Express · Prisma ORM                  │
│                                                             │
│  /auth          →  Signup, Login (bcrypt + JWT)             │
│  /notes         →  CRUD, search, filter, share toggle       │
│  /notes/:id/    →                                           │
│    generate-summary  →  AI service → Gemini API             │
│  /shared/:id    →  Public read-only note (no auth)          │
│  /dashboard     →  Aggregated productivity insights         │
└───────────────────────┬─────────────────────────────────────┘
                        │ Prisma Client
┌───────────────────────▼─────────────────────────────────────┐
│                   SQLite Database (dev.db)                  │
│              User  ──< Note  (one-to-many)                  │
│  Note stores tags as JSON string, AI insights as JSON blob  │
└─────────────────────────────────────────────────────────────┘
                        │ HTTPS
┌───────────────────────▼─────────────────────────────────────┐
│               Google Gemini API (gemini-2.0-flash)          │
│   Prompt → JSON  { summary, action_items, suggested_title } │
└─────────────────────────────────────────────────────────────┘
```

### Frontend

Built with **React 18 + Vite**. All routing is client-side via React Router v6. Global state is managed through two lightweight React Contexts:

- **AuthContext** — stores the authenticated user, handles login/signup/logout, and persists the JWT to `localStorage`.
- **ThemeContext** — toggles between dark and light mode via a `data-theme` attribute on `<html>`, persisted to `localStorage`.

The UI is styled with scoped CSS-in-JS strings (no external CSS framework dependency), using CSS custom properties for theming. Fonts are loaded from Google Fonts: **Playfair Display** (display/headings) and **DM Mono** (body/code).

### Backend

An **Express** server organised into feature-based route files:

| File                  | Responsibility                                                          |
| --------------------- | ----------------------------------------------------------------------- |
| `auth.routes.js`      | Signup and login — bcrypt hashing, JWT issuance                         |
| `notes.routes.js`     | Notes CRUD, tag management, share toggle, AI summary trigger            |
| `shared.routes.js`    | Public note view — no auth required                                     |
| `dashboard.routes.js` | Aggregated insights for the logged-in user                              |
| `auth.middleware.js`  | JWT verification — attaches `req.user` to protected routes              |
| `ai.service.js`       | Gemini API wrapper — structured prompt, JSON parsing, graceful fallback |

All protected routes use the `authenticate` middleware, which verifies the Bearer token and confirms the user still exists in the database.

### Database

**SQLite** managed via **Prisma ORM**. Chosen for zero-infrastructure setup during development; the Prisma schema can be pointed at PostgreSQL with a one-line datasource change for production.

Two models:

- **User** — id, name, email (unique), passwordHash, aiUsageCount, createdAt
- **Note** — id, title, content, tags (JSON string), isArchived, isPublic, shareId (unique token for public URLs), aiInsights (JSON blob), lastAiRunAt, userId (FK → User), createdAt, updatedAt

### AI Integration

The `/notes/:id/generate-summary` endpoint calls `ai.service.js`, which sends a structured prompt to **Gemini 2.0 Flash** instructing it to return only a JSON object with `summary`, `action_items`, and `suggested_title`. The response is validated for shape before being stored on the note row. Every successful AI call increments `user.aiUsageCount` atomically. If the Gemini API fails, a typed fallback object is returned so the endpoint never crashes the user's session.

---

## Tech Stack

| Layer    | Choice                                     | Why                                                |
| -------- | ------------------------------------------ | -------------------------------------------------- |
| Frontend | React 18 + Vite                            | Fast HMR, modern bundler, minimal config           |
| Routing  | React Router v6                            | Declarative, supports lazy loading                 |
| Backend  | Node.js + Express                          | Familiar, lightweight, easy to extend              |
| ORM      | Prisma                                     | Type-safe queries, excellent migration tooling     |
| Database | SQLite (dev)                               | Zero setup; swap to Postgres for production        |
| Auth     | bcryptjs + jsonwebtoken                    | Industry-standard, no external service dependency  |
| AI       | Google Gemini 2.0 Flash (`@google/genai`)  | Fast, cost-effective, strong instruction following |
| Styling  | CSS custom properties + scoped CSS strings | No build step for styles, full theme control       |

---

## Project Structure

```
peblo-notes/
├── peblo-notes-backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── middleware/
│   │   │   └── auth.middleware.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── notes.routes.js
│   │   │   ├── shared.routes.js
│   │   │   └── dashboard.routes.js
│   │   ├── services/
│   │   │   └── ai.service.js
│   │   ├── utils/
│   │   │   └── auth.utils.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
└── peblo-notes-frontend/
    ├── src/
    │   ├── context/
    │   │   ├── AuthContext.jsx
    │   │   └── ThemeContext.jsx
    │   ├── layouts/
    │   │   └── DashboardLayout.jsx
    │   ├── components/
    │   │   ├── NotesList.jsx
    │   │   └── NoteEditor.jsx
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── SignupPage.jsx
    │   │   ├── WorkspacePage.jsx
    │   │   ├── InsightsDashboard.jsx
    │   │   └── PublicNote.jsx
    │   ├── utils/
    │   │   └── api.js
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── .env.example
    └── package.json
```

---

## Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- A **Google Gemini API key** — get one free at [aistudio.google.com](https://aistudio.google.com)

---

## Environment Variables

### Backend — `peblo-notes-backend/.env`

Copy `.env.example` to `.env` and fill in the values:

```
DATABASE_URL=file:./dev.db
JWT_SECRET=          # any long random string, e.g. output of: openssl rand -hex 32
GEMINI_API_KEY=      # your Google AI Studio key
PORT=3000
```

### Frontend — `peblo-notes-frontend/.env`

```
VITE_API_URL=http://localhost:3000
```

---

## Setup & Installation

### 1. Clone the repository

```bash
git clone https://github.com/your-username/peblo-notes.git
cd peblo-notes
```

### 2. Set up the backend

```bash
cd peblo-notes-backend

# Install dependencies
npm install

# Copy and fill in environment variables
cp .env.example .env
# → open .env and set JWT_SECRET and GEMINI_API_KEY

# Create the SQLite database and run migrations
npx prisma db push

# (Optional) Inspect the database in your browser
npx prisma studio
```

### 3. Set up the frontend

```bash
cd ../peblo-notes-frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
# → VITE_API_URL defaults to http://localhost:3000, no changes needed for local dev
```

---

## Running the Application

Open **two terminal windows**.

**Terminal 1 — Backend:**

```bash
cd peblo-notes-backend
npm run dev
# Server starts at http://localhost:3000
```

**Terminal 2 — Frontend:**

```bash
cd peblo-notes-frontend
npm run dev
# App opens at http://localhost:5173
```

Visit `http://localhost:5173` in your browser. Create an account to get started.

### Recommended `package.json` scripts

Add these to `peblo-notes-backend/package.json` if not already present:

```json
{
  "scripts": {
    "dev": "nodemon src/server.js",
    "start": "node src/server.js"
  }
}
```

And to `peblo-notes-frontend/package.json`:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

---

## Testing the Application

### Manual walkthrough

1. **Sign up** at `/signup` — creates an account and redirects to the workspace.
2. **Create a note** — click the `+` button in the notes sidebar.
3. **Write content** — type in the title and content fields; auto-save fires after ~1.2 seconds of inactivity (watch the "Saved" indicator in the toolbar).
4. **Add tags** — type a tag in the tag field and press `Enter` or `,`.
5. **Generate AI summary** — click "AI Summary" in the toolbar; the insights panel slides in with summary, action items, and a suggested title.
6. **Share a note** — click "Share" in the toolbar to generate a public link; click the copy icon to copy it. Open the link in an incognito window to confirm it works without login.
7. **Search notes** — type in the search bar in the sidebar; results filter in real time.
8. **Filter by tag** — click a tag chip below the search bar.
9. **View insights** — click "Insights" in the left rail to open the dashboard.
10. **Toggle dark/light mode** — click the sun/moon button at the bottom of the left rail.

### API testing with curl

```bash
# Sign up
curl -X POST http://localhost:3000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Save the returned token, then create a note
TOKEN="<paste token here>"

curl -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"My first note","content":"Meeting notes from today.","tags":["work"]}'

# Generate AI summary (replace NOTE_ID)
curl -X POST http://localhost:3000/notes/NOTE_ID/generate-summary \
  -H "Authorization: Bearer $TOKEN"

# Dashboard insights
curl http://localhost:3000/dashboard/insights \
  -H "Authorization: Bearer $TOKEN"
```

### Database inspection

```bash
cd peblo-notes-backend
npx prisma studio
# Opens a visual DB browser at http://localhost:5555
```

---

## API Reference

| Method | Endpoint                      | Auth | Description                                               |
| ------ | ----------------------------- | ---- | --------------------------------------------------------- |
| POST   | `/auth/signup`                | ❌   | Register a new user                                       |
| POST   | `/auth/login`                 | ❌   | Login, receive JWT                                        |
| GET    | `/notes`                      | ✅   | List notes (`?search=`, `?tags=`, `?sort=`, `?archived=`) |
| POST   | `/notes`                      | ✅   | Create a note                                             |
| GET    | `/notes/:id`                  | ✅   | Fetch a single note                                       |
| PATCH  | `/notes/:id`                  | ✅   | Update title, content, tags, archive status, or sharing   |
| POST   | `/notes/:id/generate-summary` | ✅   | Run AI analysis and store insights                        |
| GET    | `/shared/:shareId`            | ❌   | Fetch a publicly shared note by share token               |
| GET    | `/dashboard/insights`         | ✅   | Aggregated productivity data                              |

---

## Key Design Decisions

**`shareId` separate from `id`** — Public share URLs use a random UUID token rather than the note's primary key. This keeps internal IDs private and allows revoking share access (by nulling `shareId`) without affecting the note itself.

**Tag storage as JSON string** — SQLite has no native array type. Tags are stored as `JSON.stringify(["tag1","tag2"])` and parsed on read. Migrating to PostgreSQL requires only changing the Prisma field type to `String[]`.

**AI fallback pattern** — `ai.service.js` catches all Gemini errors and returns a typed fallback object with `_fallback: true`. The API endpoint always responds with HTTP 200 + the fallback; the frontend can display a warning badge without crashing.

**Atomic `aiUsageCount` increment** — Prisma's `{ increment: 1 }` operation is a single SQL `UPDATE ... SET count = count + 1`, safe under concurrent requests.

**`RequireGuest` route guard** — Prevents authenticated users from reaching `/login` or `/signup`, redirecting them straight to the workspace. Avoids the flash of auth pages on hard refresh.

**CSS custom properties for theming** — A single `data-theme` attribute toggle on `<html>` flips every colour in the app. No re-renders, no per-component class toggling.
