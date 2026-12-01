// ALL communication with the backend lives in this one file.
// Components never call fetch() directly - they call these functions.
// Each function matches one backend endpoint.

const API_URL = process.env.API_URL || "http://localhost:5000";

// There is no login yet, so we give every browser a random id and remember it.
// The backend uses it (header "x-user-id") to keep each user's chats separate.
export const getUserId = () => {
  let id = localStorage.getItem("userId");
  if (!id) {
    id = "user-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("userId", id);
  }
  return id;
};

// Helper for normal JSON requests. Backend replies { success, data } or { success:false, error }.
const request = async (path, options = {}) => {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", "x-user-id": getUserId() },
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Request failed");
  return json.data;
};

// ---- Chat CRUD -------------------------------------------------------------
export const createChat = () => request("/api/chats", { method: "POST", body: "{}" });
export const getChats = () => request("/api/chats");
export const getChat = (id) => request(`/api/chats/${id}`);
export const renameChat = (id, title) =>
  request(`/api/chats/${id}`, { method: "PUT", body: JSON.stringify({ title }) });
export const deleteChat = (id) => request(`/api/chats/${id}`, { method: "DELETE" });

// ---- Streaming -------------------------------------------------------------
// The backend sends Server-Sent Events, which look like this:
//     data: {"text":"Hello "}\n\n
//     data: {"text":"world"}\n\n
//     event: done\ndata: {"chatId":"...","title":"..."}\n\n
// EventSource can't do POST, so we use fetch and read the response body piece by piece.
export const streamMessage = async (chatId, prompt, { onText, onError, signal }) => {
  const res = await fetch(`${API_URL}/api/chats/${chatId}/messages/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-user-id": getUserId() },
    body: JSON.stringify({ prompt }),
    signal, // lets the "Stop" button cancel the request
  });

  // Errors before streaming starts (bad id, empty prompt...) come back as normal JSON
  if (!res.ok) {
    const json = await res.json();
    throw new Error(json.error || "Request failed");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = ""; // network chunks can cut an event in half, so we collect text here

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n"); // events are separated by a blank line
    buffer = events.pop(); // last piece may be unfinished - keep it for next round

    for (const event of events) {
      const lines = event.split("\n");
      const eventName = lines.find((l) => l.startsWith("event: "))?.slice(7) || "message";
      const dataLine = lines.find((l) => l.startsWith("data: "));
      if (!dataLine) continue;

      const payload = JSON.parse(dataLine.slice(6));
      if (eventName === "message" && payload.text) onText(payload.text);
      if (eventName === "error") onError(payload.error);
    }
  }
};
