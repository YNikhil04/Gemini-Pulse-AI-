// Builds the Express app (middleware + routes). server.js starts it.
import express from "express";
import cors from "cors";
import attachUser from "./middleware/user.middleware.js";
import { notFound, errorHandler } from "./middleware/error.middleware.js";
import chatRoutes from "./routes/chat.routes.js";
import { askOnce } from "./controllers/message.controller.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "*" })); // let the React frontend call us
app.use(express.json());
app.use(attachUser); // sets req.userId for every request

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/chats", chatRoutes);
app.post("/", askOnce); // legacy route (stateless) - delete once the frontend uses /api/chats

app.use(notFound);
app.use(errorHandler); // must be LAST

export default app;
