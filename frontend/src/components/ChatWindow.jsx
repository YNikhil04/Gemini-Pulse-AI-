import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble.jsx";

// The scrollable area that shows all messages of the open chat.
export default function ChatWindow({ messages, isStreaming }) {
  const bottomRef = useRef(null);

  // Whenever messages change (new text streamed in), scroll to the bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="chat-window welcome">
        <h2>How can I help you today?</h2>
        <p>Ask anything - answers stream in live.</p>
      </div>
    );
  }

  return (
    <div className="chat-window">
      {messages.map((msg, index) => {
        // The last AI message that is still empty = waiting for the first word
        const isLast = index === messages.length - 1;
        const waiting = isStreaming && isLast && msg.role === "model" && msg.text === "";
        return <MessageBubble key={index} message={msg} waiting={waiting} />;
      })}
      <div ref={bottomRef} />
    </div>
  );
}
