// ROUTES = just a map of "URL + method -> controller function". No logic here.
import { Router } from "express";
import {
  createChat,
  getChats,
  getChatById,
  renameChat,
  deleteChat,
} from "../controllers/chat.controller.js";
import { sendMessage, streamMessage } from "../controllers/message.controller.js";
import validateObjectId from "../middleware/validateId.middleware.js";

const router = Router();

// Chat CRUD
router.post("/", createChat); //          POST   /api/chats
router.get("/", getChats); //             GET    /api/chats
router.get("/:id", validateObjectId, getChatById); //   GET    /api/chats/:id
router.put("/:id", validateObjectId, renameChat); //    PUT    /api/chats/:id
router.delete("/:id", validateObjectId, deleteChat); // DELETE /api/chats/:id

// Talk to the AI inside a chat
router.post("/:id/messages", validateObjectId, sendMessage); //         normal
router.post("/:id/messages/stream", validateObjectId, streamMessage); // streaming

export default router;
