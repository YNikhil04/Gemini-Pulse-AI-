// The "brain" of the frontend. It owns the state and decides what happens on each click.
// Child components (Sidebar, ChatWindow, MessageInput) only display things and call the functions we pass in.

import { useEffect, useRef, useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import ChatWindow from "./components/ChatWindow.jsx";
import MessageInput from "./components/MessageInput.jsx";
import * as api from "./api/chatApi.js";

export default function App() {
  const [chats, setChats] = useState([]); //               sidebar list
  const [activeChatId, setActiveChatId] = useState(null); // which chat is open
  const [messages, setMessages] = useState([]); //          messages of the open chat
  const [isStreaming, setIsStreaming] = useState(false); // true while the AI is answering
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false); // only used on small screens
  const abortRef = useRef(null); //                         holds the controller for the Stop button

  // Reload the sidebar list from the backend
  const loadChats = async () => {
    try {
      setChats(await api.getChats());
    } catch (err) {
      setError(err.message);
    }
  };

  // Runs once when the page opens
  useEffect(() => {
    loadChats();
  }, []);

  // ---- sidebar actions ------------------------------------------------------
  const handleNewChat = () => {
    setActiveChatId(null); // chat is created in the database when the first message is sent
    setMessages([]);
    setError("");
    setSidebarOpen(false);
  };

  const handleSelectChat = async (id) => {
    try {
      setError("");
      const chat = await api.getChat(id);
      setActiveChatId(chat._id);
      setMessages(chat.messages);
      setSidebarOpen(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRenameChat = async (id) => {
    const current = chats.find((c) => c._id === id);
    const title = window.prompt("Rename chat:", current?.title);
    if (!title || !title.trim()) return;
    try {
      await api.renameChat(id, title);
      loadChats();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteChat = async (id) => {
    if (!window.confirm("Delete this chat?")) return;
    try {
      await api.deleteChat(id);
      if (id === activeChatId) handleNewChat(); // deleted the open chat -> clear the screen
      loadChats();
    } catch (err) {
      setError(err.message);
    }
  };

  // ---- sending a message ----------------------------------------------------
  const handleSend = async (prompt) => {
    setError("");
    let chatId = activeChatId;

    try {
      // 1. First message of a new conversation? Create the chat in MongoDB first.
      if (!chatId) {
        const chat = await api.createChat();
        chatId = chat._id;
        setActiveChatId(chatId);
      }

      // 2. Show the user's message + an empty AI bubble right away (feels instant)
      setMessages((prev) => [...prev, { role: "user", text: prompt }, { role: "model", text: "" }]);
      setIsStreaming(true);
      abortRef.current = new AbortController();

      // 3. Stream the answer: every piece of text is appended to the last (AI) message
      await api.streamMessage(chatId, prompt, {
        signal: abortRef.current.signal,
        onText: (piece) =>
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = { ...last, text: last.text + piece };
            return copy;
          }),
        onError: (msg) => setError(msg),
      });
    } catch (err) {
      // AbortError just means the user pressed Stop - not a real error
      if (err.name !== "AbortError") setError(err.message);
    } finally {
      setIsStreaming(false);
      loadChats(); // the chat title / order may have changed
    }
  };

  // Stop button: cancels the request. The backend notices and saves the partial answer.
  const handleStop = () => abortRef.current?.abort();

  return (
    <div className="app">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        open={sidebarOpen}
        disabled={isStreaming}
        onNew={handleNewChat}
        onSelect={handleSelectChat}
        onRename={handleRenameChat}
        onDelete={handleDeleteChat}
      />

      <main className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
            ☰
          </button>
          <h1>Gemini-Pulse AI</h1>
        </header>

        <ChatWindow messages={messages} isStreaming={isStreaming} />

        {error && <div className="error">⚠ {error}</div>}

        <MessageInput isStreaming={isStreaming} onSend={handleSend} onStop={handleStop} />
      </main>
    </div>
  );
}
