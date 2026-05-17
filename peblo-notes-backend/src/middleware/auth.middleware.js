// src/middleware/auth.middleware.js

import prisma from "../lib/prisma.js";
import { verifyToken } from "../utils/auth.utils.js";

/**
 * Protects routes by verifying the Bearer JWT in the Authorization header.
 *
 * On success  → attaches `req.user` (full user row minus passwordHash) and calls next().
 * On failure  → responds with an appropriate 401 error and halts the chain.
 *
 * Usage:
 *   router.get('/protected', authenticate, (req, res) => {
 *     res.json({ user: req.user });
 *   });
 */
export async function authenticate(req, res, next) {
  try {
    // --- Extract token ---
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "MISSING_TOKEN",
        message: "Authorization header with Bearer token is required.",
      });
    }

    const token = authHeader.split(" ")[1]; // "Bearer <token>"

    // --- Verify & decode ---
    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      // Distinguish expired tokens from invalid ones for better client UX
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({
          error: "TOKEN_EXPIRED",
          message: "Your session has expired. Please log in again.",
        });
      }
      return res.status(401).json({
        error: "INVALID_TOKEN",
        message: "The provided token is invalid.",
      });
    }

    // --- Confirm user still exists in DB ---
    // This guards against tokens for deleted accounts still being "valid" cryptographically.
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        aiUsageCount: true,
        createdAt: true,
        // passwordHash deliberately excluded
      },
    });

    if (!user) {
      return res.status(401).json({
        error: "USER_NOT_FOUND",
        message: "The account associated with this token no longer exists.",
      });
    }

    // --- Attach to request and proceed ---
    req.user = user;
    next();
  } catch (err) {
    console.error("[auth.middleware]", err);
    return res.status(500).json({
      error: "SERVER_ERROR",
      message: "Authentication failed due to a server error.",
    });
  }
}
