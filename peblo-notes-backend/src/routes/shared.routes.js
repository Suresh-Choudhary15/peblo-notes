// src/routes/shared.routes.js

import { Router } from "express";
import prisma from "../lib/prisma.js";

const router = Router();

// ---------------------------------------------------------------------------
// GET /shared/:shareId — Public note view (no auth required)
//
// Resolves a note by its share token rather than its primary ID.
// Only serves the note if isPublic is still true — revoking sharing
// (isPublic: false clears shareId) immediately breaks existing links.
// ---------------------------------------------------------------------------
router.get("/:shareId", async (req, res) => {
  try {
    const { shareId } = req.params;

    const note = await prisma.note.findUnique({
      where: { shareId },
      include: {
        user: {
          select: { name: true }, // expose author name, never email or hash
        },
      },
    });

    // Treat "not found" and "not public" identically to prevent probing
    if (!note || !note.isPublic) {
      return res.status(404).json({
        error: "NOT_FOUND",
        message: "This note does not exist or is no longer shared.",
      });
    }

    // Parse tags before sending
    const tags = (() => {
      try {
        const parsed = JSON.parse(note.tags);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    })();

    return res.status(200).json({
      note: {
        id: note.id,
        title: note.title,
        content: note.content,
        tags,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        author: note.user.name,
      },
    });
  } catch (err) {
    console.error("[GET /shared/:shareId]", err);
    return res
      .status(500)
      .json({ error: "SERVER_ERROR", message: "Failed to load shared note." });
  }
});

export default router;
