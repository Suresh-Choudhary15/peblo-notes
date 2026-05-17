// src/services/ai.service.js

import { GoogleGenAI } from "@google/genai";

// Initialise once — reused across all calls
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MODEL = "gemini-2.0-flash"; // fast, cost-effective, sufficient for text tasks

/**
 * The structured prompt instructs Gemini to return ONLY valid JSON.
 * We define the exact shape we expect so parsing is predictable.
 */
function buildPrompt(content) {
  return `
You are a productivity assistant. Analyze the note content below and respond with ONLY a valid JSON object — no markdown, no code fences, no explanation.

The JSON must follow this exact shape:
{
  "summary": "A concise 2-3 sentence summary of the note.",
  "action_items": ["Action item 1", "Action item 2"],
  "suggested_title": "A short, descriptive title (max 8 words)"
}

Rules:
- If there are no clear action items, return an empty array for action_items.
- Never include text outside the JSON object.
- Keep the summary factual and neutral.
- The suggested_title should be specific, not generic (avoid titles like "Note Summary").

NOTE CONTENT:
---
${content}
---
`.trim();
}

/**
 * Fallback result returned when AI analysis fails.
 * Ensures the endpoint always responds with the correct shape.
 */
function fallbackResult(reason = "AI analysis unavailable.") {
  return {
    summary: reason,
    action_items: [],
    suggested_title: "Untitled Note",
    _fallback: true, // lets the client know this wasn't a real AI response
  };
}

/**
 * Analyse note content with Gemini and return structured insights.
 *
 * @param {string} content  - Raw note text
 * @param {string} title    - Existing note title (used as context if content is sparse)
 * @returns {Promise<{ summary: string, action_items: string[], suggested_title: string }>}
 */
export async function analyzeNote(content, title = "") {
  // Guard: don't waste an API call on empty notes
  const combinedText = `${title}\n${content}`.trim();
  if (combinedText.length < 20) {
    return fallbackResult(
      "Note is too short to analyze. Add more content and try again.",
    );
  }

  try {
    const prompt = buildPrompt(combinedText);

    const response = await genAI.models.generateContent({
      model: MODEL,
      contents: prompt,
    });

    const rawText = response.text?.trim() ?? "";

    if (!rawText) {
      console.warn("[ai.service] Gemini returned an empty response.");
      return fallbackResult("AI returned an empty response.");
    }

    // Strip any accidental markdown fences the model might add despite instructions
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned);

    // Validate the shape before returning — don't trust the model blindly
    const result = {
      summary:
        typeof parsed.summary === "string"
          ? parsed.summary
          : fallbackResult().summary,

      action_items: Array.isArray(parsed.action_items)
        ? parsed.action_items.filter((i) => typeof i === "string")
        : [],

      suggested_title:
        typeof parsed.suggested_title === "string" &&
        parsed.suggested_title.trim()
          ? parsed.suggested_title.trim()
          : title || "Untitled Note",
    };

    return result;
  } catch (err) {
    // JSON.parse failure or network error — log and degrade gracefully
    if (err instanceof SyntaxError) {
      console.error(
        "[ai.service] Failed to parse Gemini response as JSON:",
        err.message,
      );
      return fallbackResult("AI response could not be parsed.");
    }

    console.error("[ai.service] Gemini API error:", err);
    return fallbackResult("AI service is temporarily unavailable.");
  }
}
