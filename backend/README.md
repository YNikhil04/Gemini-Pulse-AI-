# Gemini-Pulse AI – Backend (MVC)

Node.js + Express + MongoDB (Mongoose) + Google Gemini API, with real-time streaming responses.

## Run it

```bash
npm install
cp .env.example .env     # then fill in GEMINI_API_KEY and MONGO_URI
npm run dev              # or: npm start
```
`MONGO_URI` can be local (`mongodb://127.0.0.1:27017/gemini-pulse`) or a MongoDB Atlas string.

## Folder structure (MVC)

```
server.js                  entry: load .env -> connect DB -> listen
src/
  app.js                   builds the Express app (middleware + routes)
  config/db.js             Mongoose connection
  models/Chat.js           M - Mongoose schema (what we store)
  controllers/             C - the logic of each endpoint
    chat.controller.js       CRUD for chats
    message.controller.js    send message to Gemini (normal + streaming)
  routes/chat.routes.js    URL -> controller map (no logic)
  services/gemini.service.js  the only file that talks to Gemini
  middleware/              user id, id validation, error handling
```
There is no "V" folder because the View is your React frontend (that is what "decoupled" means:
frontend and backend only talk through the JSON/stream API).

**Request flow:** `Request -> route -> middleware -> controller -> model (MongoDB) / service (Gemini) -> response`

## Data model (NoSQL)

One `Chat` document = one conversation, with its messages **embedded** in an array:

```js
{ userId, title, messages: [{ role: "user"|"model", text, createdAt }], createdAt, updatedAt }
```
Index `{ userId: 1, updatedAt: -1 }` makes "my chats, newest first" an index lookup.

## API

All requests may send header `x-user-id: <any string>` (no login yet; defaults to `guest`).

| Method | URL | What it does |
|---|---|---|
| POST | `/api/chats` | **Create** a chat `{ title? }` |
| GET | `/api/chats` | **Read** all my chats (without messages) |
| GET | `/api/chats/:id` | **Read** one chat with its full history |
| PUT | `/api/chats/:id` | **Update** (rename) `{ title }` |
| DELETE | `/api/chats/:id` | **Delete** a chat |
| POST | `/api/chats/:id/messages` | Send `{ prompt }`, get the full answer as JSON |
| POST | `/api/chats/:id/messages/stream` | Send `{ prompt }`, get the answer **streamed** (SSE) |
| POST | `/` | Old stateless endpoint (kept so your current frontend works) |

### Using the stream from React

`EventSource` only supports GET, so use `fetch` and read the body:

```js
const res = await fetch(`${API}/api/chats/${chatId}/messages/stream`, {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-user-id": userId },
  body: JSON.stringify({ prompt }),
});
const reader = res.body.getReader();
const decoder = new TextDecoder();
let buffer = "";
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const events = buffer.split("\n\n");
  buffer = events.pop();                       // keep the unfinished part
  for (const ev of events) {
    const dataLine = ev.split("\n").find((l) => l.startsWith("data: "));
    if (!dataLine) continue;
    const payload = JSON.parse(dataLine.slice(6));
    if (payload.text) setAnswer((prev) => prev + payload.text);  // append each piece
  }
}
```
Events: plain `data: {"text": "..."}` pieces, then `event: done` (chatId, title), or `event: error`.

## Resume points -> where they live in the code

| Resume claim | Code |
|---|---|
| Real-time, low-latency GenAI chat, decoupled full-stack MERN | `/messages/stream` route; React frontend is separate, talks via API + CORS (`app.js`) |
| Async server logic (Node/Express) for heavy AI streaming payloads | `streamMessage` in `message.controller.js` (`async/await` + `for await` over Gemini chunks) |
| NoSQL MongoDB schema for high-speed user histories | `models/Chat.js` (embedded messages + compound index) |
| Non-blocking response streaming, optimized processing time | Chunks written to the client as they arrive instead of waiting for the full answer; `X-Accel-Buffering: no`; list endpoint skips messages (`.select("-messages")`) |

## Likely interview questions

- **Why embed messages instead of a separate Message collection?** A chat is always read as a whole, so one query returns everything (no joins). Trade-off: a document is capped at 16 MB, so for very long chats you would move messages to their own collection with a `chatId` index.
- **Why SSE and not WebSockets?** The data flows one way (server -> client) per request, SSE is plain HTTP, simpler, and works with `fetch`.
- **What does "non-blocking" mean here?** Node's event loop is free while awaiting Gemini, so other users are served meanwhile; we also never buffer the whole answer before sending.
- **How does Gemini remember the conversation?** We send the whole `messages` history from MongoDB on every request (`toGeminiFormat`).
- **How do users stay separated?** Every query includes `userId`; wrong owner = 404.

## Ideas to add later

JWT login (replace `user.middleware.js`), message pagination, rate limiting (`express-rate-limit`), "stop generating" button (already handled server-side on disconnect), delete-all-chats.
