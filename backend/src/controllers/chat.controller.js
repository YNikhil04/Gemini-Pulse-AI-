// CONTROLLER = the logic for each route. This file = plain CRUD on chats.
//   C reate -> createChat
//   R ead   -> getChats (list), getChatById (one)
//   U pdate -> renameChat
//   D elete -> deleteChat
// Every query includes userId, so one user can never touch another user's chat.

import Chat from "../models/Chat.js";

// CREATE  POST /api/chats    body: { title? }
export const createChat = async (req, res) => {
  const chat = await Chat.create({
    userId: req.userId,
    title: req.body.title || "New Chat",
  });
  res.status(201).json({ success: true, data: chat });
};

// READ (list)  GET /api/chats
// Sidebar list: we skip the messages array (select "-messages") so it stays light and fast.
export const getChats = async (req, res) => {
  const chats = await Chat.find({ userId: req.userId })
    .select("-messages")
    .sort({ updatedAt: -1 }); // newest first (uses our compound index)
  res.json({ success: true, count: chats.length, data: chats });
};

// READ (one)  GET /api/chats/:id   -> the chat WITH all its messages
export const getChatById = async (req, res) => {
  const chat = await Chat.findOne({ _id: req.params.id, userId: req.userId });
  if (!chat) return res.status(404).json({ success: false, error: "Chat not found" });
  res.json({ success: true, data: chat });
};

// UPDATE  PUT /api/chats/:id   body: { title }
export const renameChat = async (req, res) => {
  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ success: false, error: "Title is required" });
  }

  const chat = await Chat.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { title: title.trim() },
    { new: true } // return the updated document, not the old one
  );
  if (!chat) return res.status(404).json({ success: false, error: "Chat not found" });
  res.json({ success: true, data: chat });
};

// DELETE  DELETE /api/chats/:id
export const deleteChat = async (req, res) => {
  const chat = await Chat.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!chat) return res.status(404).json({ success: false, error: "Chat not found" });
  res.json({ success: true, message: "Chat deleted" });
};
