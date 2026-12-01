// SERVICE = talks to the outside world (Google Gemini). Controllers call these
// functions, so if you ever swap Gemini for another AI, only this file changes.

import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-3-flash-preview";

// Gemini wants history as: [{ role: "user" | "model", parts: [{ text }] }]
// Our DB messages are { role, text }, so we convert them here.
const toGeminiFormat = (messages) =>
  messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));

const config = { temperature: 0.4 };

// Normal request: wait for the full answer, return it as a string.
export const generateReply = async (messages) => {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: toGeminiFormat(messages),
    config,
  });
  return response.text;
};

// Streaming request: returns an async iterable. Each "chunk" is a small piece
// of the answer, so we can forward it to the browser immediately.
export const generateReplyStream = (messages) =>
  ai.models.generateContentStream({
    model: MODEL,
    contents: toGeminiFormat(messages),
    config,
  });
