// src/routes/notes.routes.js

import { Router } from "express";
import prisma from "../lib/prisma.js";
import { v4 as uuidv4 } from "uuid";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

/**
 * Safely parse a JSON-stringified tags array stored in SQLite.
 * Always returns a plain array — never throws.
 * @param {string} raw
 * @returns {string[]}
 */
function parseTags(raw) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Serialize a tags array to JSON string for storage.
 * Lowercases and deduplicates tags before saving.
 * @param {string[]} tags
 * @returns {string}
 */
function serializeTags(tags) {
  if (!Array.isArray(tags)) return "[]";
  const cleaned = [...new Set(tags.map((t) => String(t).toLowerCase().trim()))];
  return JSON.stringify(cleaned);
}

/**
 * Format a raw Prisma Note row for API responses.
 * Deserializes tags and strips internal fields.
 * @param {object} note
 * @returns {object}
 */
function formatNote(note) {
  return {
    ...note,
    tags: parseTags(note.tags),
  };
}

/**
 * Verify the note exists and belongs to the requesting user.
 * Returns { note, error } — caller checks for error before proceeding.
 */
async function resolveOwnedNote(noteId, userId, res) {
  const note = await prisma.note.findUnique({ where: { id: noteId } });

  if (!note) {
    res
      .status(404)
      .json({ error: "NOTE_NOT_FOUND", message: "Note not found." });
    return { note: null, error: true };
  }

  if (note.userId !== userId) {
    res.status(403).json({
      error: "FORBIDDEN",
      message: "You do not have access to this note.",
    });
    return { note: null, error: true };
  }

  return { note, error: false };
}

// ---------------------------------------------------------------------------
// All routes below require authentication
// ---------------------------------------------------------------------------
router.use(authenticate);

// ---------------------------------------------------------------------------
// POST /notes — Create a new note
// ---------------------------------------------------------------------------
router.post("/", async (req, res) => {
  try {
    const { title, content = "", tags = [] } = req.body;

    if (!title || String(title).trim() === "") {
      return res.status(400).json({
        error: "MISSING_TITLE",
        message: "A note must have a title.",
      });
    }

    const note = await prisma.note.create({
      data: {
        title: String(title).trim(),
        content: String(content),
        tags: serializeTags(tags),
        userId: req.user.id,
      },
    });

    return res.status(201).json({
      message: "Note created.",
      note: formatNote(note),
    });
  } catch (err) {
    console.error("[POST /notes]", err);
    return res
      .status(500)
      .json({ error: "SERVER_ERROR", message: "Failed to create note." });
  }
});

// ---------------------------------------------------------------------------
// GET /notes — List all notes for the logged-in user
//
// Query parameters:
//   search  (string)  — keyword match across title and content
//   tags    (string)  — comma-separated list, e.g. ?tags=work,meeting
//   sort    (string)  — "updated" (default) | "created" | "title"
//   archived (boolean) — "true" to show archived notes; defaults to false
// ---------------------------------------------------------------------------
router.get("/", async (req, res) => {
  try {
    const {
      search = "",
      tags: tagsParam = "",
      sort = "updated",
      archived = "false",
    } = req.query;

    const showArchived = archived === "true";

    // --- Fetch all notes for this user from DB ---
    // SQLite doesn't support full-text search natively, so we pull the user's
    // notes and filter in-process. For a production app on Postgres you'd
    // push this into a WHERE clause with tsvector or ilike.
    const allNotes = await prisma.note.findMany({
      where: {
        userId: req.user.id,
        isArchived: showArchived,
      },
    });

    // Parse tags from JSON strings for all notes once
    let notes = allNotes.map(formatNote);

    // --- Keyword search across title and content ---
    if (search.trim()) {
      const keyword = search.trim().toLowerCase();
      notes = notes.filter(
        (n) =>
          n.title.toLowerCase().includes(keyword) ||
          n.content.toLowerCase().includes(keyword),
      );
    }

    // --- Tag filtering (all requested tags must be present) ---
    if (tagsParam.trim()) {
      const filterTags = tagsParam
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      notes = notes.filter((n) =>
        filterTags.every((ft) => n.tags.includes(ft)),
      );
    }

    // --- Sorting ---
    const SORT_MAP = {
      updated: (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
      created: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      title: (a, b) => a.title.localeCompare(b.title),
    };

    const sortFn = SORT_MAP[sort] ?? SORT_MAP.updated;
    notes.sort(sortFn);

    return res.status(200).json({
      count: notes.length,
      notes,
    });
  } catch (err) {
    console.error("[GET /notes]", err);
    return res
      .status(500)
      .json({ error: "SERVER_ERROR", message: "Failed to fetch notes." });
  }
});

// ---------------------------------------------------------------------------
// GET /notes/:id — Fetch a single note
// ---------------------------------------------------------------------------
router.get("/:id", async (req, res) => {
  try {
    const { note, error } = await resolveOwnedNote(
      req.params.id,
      req.user.id,
      res,
    );
    if (error) return;

    return res.status(200).json({ note: formatNote(note) });
  } catch (err) {
    console.error("[GET /notes/:id]", err);
    return res
      .status(500)
      .json({ error: "SERVER_ERROR", message: "Failed to fetch note." });
  }
});

// ---------------------------------------------------------------------------
// PATCH /notes/:id — Update title, content, tags, archive status, or sharing
//
// Accepts any combination of: title, content, tags, isArchived, isPublic.
// Only the provided fields are updated (true partial update).
// Setting isPublic: true generates a stable shareId if one doesn't exist.
// Setting isPublic: false clears the shareId, effectively revoking the link.
// ---------------------------------------------------------------------------
router.patch("/:id", async (req, res) => {
  try {
    const { note, error } = await resolveOwnedNote(
      req.params.id,
      req.user.id,
      res,
    );
    if (error) return;

    const { title, content, tags, isArchived, isPublic } = req.body;
    const updates = {};

    if (title !== undefined) {
      if (String(title).trim() === "") {
        return res.status(400).json({
          error: "INVALID_TITLE",
          message: "Title cannot be empty.",
        });
      }
      updates.title = String(title).trim();
    }

    if (content !== undefined) {
      updates.content = String(content);
    }

    if (tags !== undefined) {
      updates.tags = serializeTags(tags);
    }

    if (isArchived !== undefined) {
      updates.isArchived = Boolean(isArchived);
    }

    // --- Share link logic ---
    if (isPublic !== undefined) {
      updates.isPublic = Boolean(isPublic);

      if (isPublic) {
        // Reuse an existing shareId so the link stays stable across edits
        updates.shareId = note.shareId ?? uuidv4();
      } else {
        // Revoke access by clearing the shareId — old links immediately 404
        updates.shareId = null;
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: "NO_CHANGES",
        message: "No updatable fields were provided.",
      });
    }

    const updated = await prisma.note.update({
      where: { id: note.id },
      data: updates,
    });

    return res.status(200).json({
      message: "Note updated.",
      note: formatNote(updated),
    });
  } catch (err) {
    console.error("[PATCH /notes/:id]", err);
    return res
      .status(500)
      .json({ error: "SERVER_ERROR", message: "Failed to update note." });
  }
});

// src/routes/notes.routes.js  — add this import at the top
import { analyzeNote } from "../services/ai.service.js";

// ---------------------------------------------------------------------------
// POST /notes/:id/generate-summary
//
// Calls Gemini to produce a summary, action items, and a suggested title
// for the note. Stores the result on the note row and increments the
// user's aiUsageCount so the dashboard can track AI usage over time.
// ---------------------------------------------------------------------------
router.post("/:id/generate-summary", async (req, res) => {
  try {
    const { note, error } = await resolveOwnedNote(
      req.params.id,
      req.user.id,
      res,
    );
    if (error) return;

    if (!note.content || note.content.trim().length < 20) {
      return res.status(422).json({
        error: "CONTENT_TOO_SHORT",
        message: "Add more content to your note before generating a summary.",
      });
    }

    // --- Call AI service ---
    const aiResult = await analyzeNote(note.content, note.title);

    // --- Persist the AI output back to the note row ---
    // We store it as a JSON string in a new `aiInsights` field.
    // Add this to your Prisma schema:
    //   aiInsights  String?   // JSON: { summary, action_items, suggested_title }
    //   lastAiRunAt DateTime?
    const updatedNote = await prisma.note.update({
      where: { id: note.id },
      data: {
        aiInsights: JSON.stringify(aiResult),
        lastAiRunAt: new Date(),
      },
    });

    // --- Increment the user's AI usage counter atomically ---
    await prisma.user.update({
      where: { id: req.user.id },
      data: { aiUsageCount: { increment: 1 } },
    });

    return res.status(200).json({
      message: aiResult._fallback
        ? "Summary generated with fallback (AI service degraded)."
        : "Summary generated successfully.",
      insights: aiResult,
      note: formatNote(updatedNote),
    });
  } catch (err) {
    console.error("[POST /notes/:id/generate-summary]", err);
    return res.status(500).json({
      error: "SERVER_ERROR",
      message: "Failed to generate summary.",
    });
  }
});

export default router;
