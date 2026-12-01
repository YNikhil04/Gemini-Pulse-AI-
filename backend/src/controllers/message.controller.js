// CONTROLLER for talking to the AI. Two ways to send a message into a chat:
//   sendMessage   -> waits for the full answer, returns it as JSON
//   streamMessage -> sends the answer piece by piece (Server-Sent Events)
// Both save the conversation to MongoDB.

import Chat from "../models/Chat.js";
import { generateReply, generateReplyStream } from "../services/gemini.service.js";

const MAX_PROMPT_LENGTH = 4000;

// ---- small helpers ---------------------------------------------------------

// Returns the trimmed prompt, or null if it is missing/too long.
const getPrompt = (req) => {
  const prompt = req.body.prompt;
  if (typeof prompt !== "string" || !prompt.trim()) return null;
  if (prompt.length > MAX_PROMPT_LENGTH) return null;
  return prompt.trim();
};

// Adds the user's message to the chat (in memory, not saved yet).
// The first message also becomes the chat title.
const addUserMessage = (chat, prompt) => {
  chat.messages.push({ role: "user", text: prompt });
  if (chat.messages.length === 1) {
    chat.title = prompt.slice(0, 40);
  }
};

// ---- 1) normal (non-streaming) --------------------------------------------
// POST /api/chats/:id/messages    body: { prompt }
export const sendMessage = async (req, res) => {
  const prompt = getPrompt(req);
  if (!prompt) {
    return res.status(400).json({ success: false, error: `Prompt is required (max ${MAX_PROMPT_LENGTH} chars).` });
  }

  const chat = await Chat.findOne({ _id: req.params.id, userId: req.userId });
  if (!chat) return res.status(404).json({ success: false, error: "Chat not found" });

  addUserMessage(chat, prompt);

  let answer;
  try {
    answer = await generateReply(chat.messages); // whole history = Gemini remembers context
  } catch (error) {
    console.error("Gemini Error:", error.message);
    return res.status(500).json({ success: false, error: "AI Service Error" });
  }

  chat.messages.push({ role: "model", text: answer });
  await chat.save(); // saves user message + AI answer + title in one write

  res.json({ success: true, answer, data: chat });
};

// ---- 2) streaming (real-time) ---------------------------------------------
// POST /api/chats/:id/messages/stream    body: { prompt }
//
// How it works:
//  1. Tell the browser "this is an event stream, keep the connection open".
//  2. Gemini gives us the answer in small chunks. We write each chunk to the
//     response the moment it arrives (non-blocking - the server stays free
//     to handle other users while waiting for Gemini).
//  3. When Gemini is done, we save the full answer in MongoDB and close.
export const streamMessage = async (req, res) => {
  const prompt = getPrompt(req);
  if (!prompt) {
    return res.status(400).json({ success: false, error: `Prompt is required (max ${MAX_PROMPT_LENGTH} chars).` });
  }

  const chat = await Chat.findOne({ _id: req.params.id, userId: req.userId });
  if (!chat) return res.status(404).json({ success: false, error: "Chat not found" });

  addUserMessage(chat, prompt);

  // Step 1: SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // stops proxies (e.g. nginx/Render) from buffering the stream
  res.flushHeaders();

  // If the user closes the tab / clicks "stop", stop wasting Gemini calls.
  let clientLeft = false;
  res.on("close", () => (clientLeft = true));

  // SSE message format: "data: <text>\n\n"
  const send = (payload, event) => {
    if (clientLeft) return;
    if (event) res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  let fullAnswer = "";
  try {
    // Step 2: forward chunks as they arrive
    const stream = await generateReplyStream(chat.messages);
    for await (const chunk of stream) {
      if (clientLeft) break;
      if (!chunk.text) continue;
      fullAnswer += chunk.text;
      send({ text: chunk.text });
    }
  } catch (error) {
    console.error("Gemini stream error:", error.message);
    send({ error: "AI Service Error" }, "error");
  }

  // Step 3: save whatever we got (even a partial answer if the user stopped early)
  if (fullAnswer) {
    chat.messages.push({ role: "model", text: fullAnswer });
    await chat.save();
  }

  send({ chatId: chat._id, title: chat.title }, "done");
  res.end();
};

// ---- 3) old single-shot endpoint, kept so your current frontend still works --
// POST /    body: { prompt }   (nothing is saved)
export const askOnce = async (req, res) => {
  const prompt = getPrompt(req);
  if (!prompt) return res.status(400).json({ error: "Prompt is required." });

  try {
    const answer = await generateReply([{ role: "user", text: prompt }]);
    res.json({ success: true, answer });
  } catch (error) {
    console.error("Gemini Error:", error.message);
    res.status(500).json({ success: false, error: "AI Service Error" });
  }
};
