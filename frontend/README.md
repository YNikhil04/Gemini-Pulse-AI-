# Gemini-Pulse AI – Frontend (React + Webpack)

Chat UI for the Gemini-Pulse backend: saved chat history, live streaming answers, stop button, rename/delete.

## Run it

```bash
npm install
cp .env.example .env     # set API_URL to your backend URL (Windows cmd: copy .env.example .env)
npm run dev              # opens http://localhost:5173
npm run build            # production build into dist/
```
Start the backend first (`npm run dev` in the backend folder).

## Folder structure

```
public/index.html          page shell (webpack adds the script tag)
webpack.config.cjs         build config: Babel for JSX, CSS loader, dev server (port 5173)
.babelrc                   tells Babel to understand modern JS + React JSX
src/
  main.jsx                 starts React
  App.jsx                  state + all the click handlers (the "brain")
  App.css                  all styling (colors at the top)
  api/chatApi.js           every backend call lives here (incl. the stream reader)
  components/
    Sidebar.jsx              chat list, new / rename / delete
    ChatWindow.jsx           message list, auto-scroll, welcome screen
    MessageBubble.jsx        one message (AI answers rendered as Markdown)
    MessageInput.jsx         text box, Send <-> Stop button
```

## How it connects to the backend

| UI action | Function in `chatApi.js` | Backend endpoint |
|---|---|---|
| Page opens / after each answer | `getChats()` | `GET /api/chats` |
| Click a chat | `getChat(id)` | `GET /api/chats/:id` |
| First message of a new chat | `createChat()` | `POST /api/chats` |
| Send message | `streamMessage()` | `POST /api/chats/:id/messages/stream` |
| ✎ Rename | `renameChat()` | `PUT /api/chats/:id` |
| 🗑 Delete | `deleteChat()` | `DELETE /api/chats/:id` |

Each browser gets a random id saved in `localStorage` and sent as the `x-user-id` header, so every
visitor only sees their own chats. (Replace with real login/JWT later.)

## How streaming works (good interview answer)

1. `handleSend` in `App.jsx` adds the user's message and an **empty** AI message to the screen.
2. `streamMessage` in `chatApi.js` calls the backend with `fetch` and reads `res.body` with a reader.
3. The backend sends small `data: {"text":"..."}` events. Network chunks can cut an event in half,
   so we keep a `buffer` and only parse complete events (separated by a blank line).
4. Each piece of text is appended to the last message with `setMessages`, so React re-renders and
   the answer appears word by word.
5. **Stop** calls `AbortController.abort()`. The backend notices the closed connection and saves the partial answer.

`EventSource` can't send POST requests, which is why `fetch` + a stream reader is used.

## Deploy (Vercel)

Import the frontend folder, set Framework Preset = **Other**, Build Command = `npm run build`, Output Directory = `dist`,
and set the environment variable `API_URL` to your deployed backend URL (e.g. the Render URL). On the backend set `CLIENT_URL` to your Vercel URL so CORS only allows your site.

## Why Webpack and not Vite?

Vite needs two compiled helper programs (esbuild and Rollup). On some Windows machines, security policies
(Smart App Control / Application Control) block them. Webpack + Babel are pure JavaScript, so they run everywhere.
The React code is identical either way.

## Ideas to add later

Login (JWT), copy-answer button, dark/light toggle, message regenerate, inline rename instead of `window.prompt`.
