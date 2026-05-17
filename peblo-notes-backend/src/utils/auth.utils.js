// src/utils/auth.utils.js

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const SALT_ROUNDS = 12;

/**
 * Hashes a plain-text password.
 * @param {string} password
 * @returns {Promise<string>} The bcrypt hash
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compares a plain-text password against a stored hash.
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Signs a JWT containing a minimal user payload.
 * Token expires in 7 days — long enough for persistent sessions
 * without requiring a refresh-token flow at this stage.
 * @param {{ id: string, email: string }} user
 * @returns {string} Signed JWT
 */
export function generateToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret)
    throw new Error("JWT_SECRET is not set in environment variables.");

  return jwt.sign({ sub: user.id, email: user.email }, secret, {
    expiresIn: "7d",
  });
}

/**
 * Verifies and decodes a JWT.
 * Returns the decoded payload or throws if invalid / expired.
 * @param {string} token
 * @returns {{ sub: string, email: string, iat: number, exp: number }}
 */
export function verifyToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret)
    throw new Error("JWT_SECRET is not set in environment variables.");

  return jwt.verify(token, secret); // throws JsonWebTokenError or TokenExpiredError
}
