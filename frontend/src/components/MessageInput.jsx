import { useState } from "react";

// Text box + Send button. While the AI is answering, Send becomes a Stop button.
export default function MessageInput({ isStreaming, onSend, onStop }) {
  const [text, setText] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim() || isStreaming) return;
    onSend(text.trim());
    setText("");
  };

  // Enter = send, Shift+Enter = new line
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) submit(e);
  };

  return (
    <form className="input-bar" onSubmit={submit}>
      <textarea
        rows={1}
        value={text}
        placeholder="Message Gemini-Pulse..."
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={4000}
      />
      {isStreaming ? (
        <button type="button" className="stop" onClick={onStop}>■ Stop</button>
      ) : (
        <button type="submit" disabled={!text.trim()}>Send</button>
      )}
    </form>
  );
}
