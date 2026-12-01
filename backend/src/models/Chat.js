// MODEL = the shape of our data in MongoDB.
//
// One Chat document = one conversation. All of its messages live INSIDE the
// document (embedded array), so loading a whole conversation is ONE fast query
// with no joins - that is the "high-speed user history" part of the design.

import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "model"], required: true },
    text: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } } // each message gets createdAt
);

const chatSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true }, // who owns this chat
    title: { type: String, default: "New Chat", trim: true },
    messages: [messageSchema],
  },
  { timestamps: true } // adds createdAt + updatedAt to the chat automatically
);

// Compound index: "all chats of a user, newest first" is the most common query,
// so MongoDB can answer it straight from the index without scanning.
chatSchema.index({ userId: 1, updatedAt: -1 });

const Chat = mongoose.model("Chat", chatSchema);
export default Chat;
