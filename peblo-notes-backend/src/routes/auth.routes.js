// src/routes/auth.routes.js

import { Router } from "express";
import prisma from "../lib/prisma.js";
import {
  hashPassword,
  verifyPassword,
  generateToken,
} from "../utils/auth.utils.js";

const router = Router();

// ---------------------------------------------------------------------------
// POST /auth/signup
// ---------------------------------------------------------------------------
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // --- Input validation ---
    if (!name || !email || !password) {
      return res.status(400).json({
        error: "MISSING_FIELDS",
        message: "name, email, and password are all required.",
      });
    }

    // Basic email shape check — full validation handled by DB unique constraint
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        error: "INVALID_EMAIL",
        message: "Please provide a valid email address.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: "WEAK_PASSWORD",
        message: "Password must be at least 8 characters long.",
      });
    }

    // --- Duplicate check ---
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        error: "EMAIL_IN_USE",
        message: "An account with this email already exists.",
      });
    }

    // --- Create user ---
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true, name: true, email: true, createdAt: true }, // never return passwordHash
    });

    const token = generateToken(user);

    return res.status(201).json({
      message: "Account created successfully.",
      token,
      user,
    });
  } catch (err) {
    console.error("[POST /auth/signup]", err);
    return res.status(500).json({
      error: "SERVER_ERROR",
      message: "Something went wrong. Please try again.",
    });
  }
});

// ---------------------------------------------------------------------------
// POST /auth/login
// ---------------------------------------------------------------------------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // --- Input validation ---
    if (!email || !password) {
      return res.status(400).json({
        error: "MISSING_FIELDS",
        message: "email and password are required.",
      });
    }

    // --- Look up user ---
    const user = await prisma.user.findUnique({ where: { email } });

    // Use a constant-time comparison path regardless of whether the user
    // exists — prevents user enumeration via timing attacks.
    const DUMMY_HASH =
      "$2a$12$KIXnbSGFJ8CGa6b2.iENp.eGvMFq3Oq7PYsMn9.XZjFGlN0JzXqMy";
    const passwordToCompare = user ? user.passwordHash : DUMMY_HASH;
    const isValid = await verifyPassword(password, passwordToCompare);

    if (!user || !isValid) {
      return res.status(401).json({
        error: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect.", // intentionally vague
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      message: "Logged in successfully.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("[POST /auth/login]", err);
    return res.status(500).json({
      error: "SERVER_ERROR",
      message: "Something went wrong. Please try again.",
    });
  }
});

export default router;
