// src/routes/dashboard.routes.js

import { Router } from "express";
import prisma from "../lib/prisma.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// All dashboard routes require authentication
router.use(authenticate);

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

/**
 * Parse tags JSON string → string[]. Never throws.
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
 * Parse aiInsights JSON string → object. Never throws.
 */
function parseInsights(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Returns an ISO date string for N days ago at midnight UTC.
 * Used to define the "last 7 days" window.
 */
function daysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/**
 * Groups notes by UTC day and counts edits per day for the last 7 days.
 * Returns an array of { date: "YYYY-MM-DD", count: number } ordered oldest → newest.
 */
function buildWeeklyActivity(notes) {
  const today = new Date();
  const days = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    days.push(d.toISOString().slice(0, 10)); // "YYYY-MM-DD"
  }

  const countsByDay = Object.fromEntries(days.map((d) => [d, 0]));

  const weekStart = daysAgo(6);
  for (const note of notes) {
    const updated = new Date(note.updatedAt);
    if (updated >= weekStart) {
      const key = updated.toISOString().slice(0, 10);
      if (key in countsByDay) countsByDay[key]++;
    }
  }

  return days.map((date) => ({ date, count: countsByDay[date] }));
}

/**
 * Tallies all tags across notes and returns the top N by frequency.
 * @param {object[]} notes  - Formatted notes with tags: string[]
 * @param {number}   topN
 * @returns {{ tag: string, count: number }[]}
 */
function topTags(notes, topN = 10) {
  const freq = {};
  for (const note of notes) {
    for (const tag of note.tags) {
      freq[tag] = (freq[tag] ?? 0) + 1;
    }
  }
  return Object.entries(freq)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, topN);
}

// ---------------------------------------------------------------------------
// GET /dashboard/insights
// ---------------------------------------------------------------------------
router.get("/insights", async (req, res) => {
  try {
    const userId = req.user.id;

    // --- Fetch everything we need in parallel ---
    const [allNotes, user] = await Promise.all([
      prisma.note.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { aiUsageCount: true },
      }),
    ]);

    // Parse tags for all notes once — used in multiple calculations below
    const notesWithTags = allNotes.map((n) => ({
      ...n,
      tags: parseTags(n.tags),
    }));

    // --- Segment notes ---
    const activeNotes = notesWithTags.filter((n) => !n.isArchived);
    const archivedNotes = notesWithTags.filter((n) => n.isArchived);

    // --- Recently edited (last 5 active notes) ---
    const recentlyEdited = activeNotes.slice(0, 5).map((n) => ({
      id: n.id,
      title: n.title,
      tags: n.tags,
      updatedAt: n.updatedAt,
      hasAiInsights: Boolean(n.aiInsights),
    }));

    // --- Notes with AI insights already generated ---
    const notesWithAI = allNotes.filter((n) => Boolean(n.aiInsights));

    // --- Most recent AI summary (for quick preview on dashboard) ---
    const latestAiNote = notesWithAI[0] ?? null; // already sorted by updatedAt desc
    const latestInsight = latestAiNote
      ? {
          noteId: latestAiNote.id,
          noteTitle: latestAiNote.title,
          ...parseInsights(latestAiNote.aiInsights),
          generatedAt: latestAiNote.lastAiRunAt,
        }
      : null;

    // --- Weekly activity (edit counts per day, last 7 days) ---
    const weeklyActivity = buildWeeklyActivity(allNotes);
    const weeklyTotal = weeklyActivity.reduce((sum, d) => sum + d.count, 0);

    // --- Notes created this week ---
    const weekStart = daysAgo(6);
    const createdThisWeek = allNotes.filter(
      (n) => new Date(n.createdAt) >= weekStart,
    ).length;

    // --- Assemble response ---
    return res.status(200).json({
      overview: {
        totalNotes: allNotes.length,
        activeNotes: activeNotes.length,
        archivedNotes: archivedNotes.length,
        publicNotes: allNotes.filter((n) => n.isPublic).length,
        createdThisWeek,
      },

      recentlyEdited, // last 5 notes touched, with lightweight metadata

      tags: {
        mostUsed: topTags(notesWithTags), // [{ tag, count }] top 10
        unique: new Set(notesWithTags.flatMap((n) => n.tags)).size,
      },

      ai: {
        totalAiCalls: user.aiUsageCount, // lifetime counter from User model
        notesWithInsights: notesWithAI.length,
        latestInsight, // null if AI never used
      },

      weeklyActivity: {
        days: weeklyActivity, // [{ date, count }] last 7 days
        totalEdits: weeklyTotal,
        averagePerDay: Number((weeklyTotal / 7).toFixed(1)),
      },
    });
  } catch (err) {
    console.error("[GET /dashboard/insights]", err);
    return res.status(500).json({
      error: "SERVER_ERROR",
      message: "Failed to load dashboard insights.",
    });
  }
});

export default router;
