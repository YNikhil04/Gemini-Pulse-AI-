import ReactMarkdown from "react-markdown";

// One message. User text is shown as-is; AI text is rendered as Markdown
// (so code blocks, lists and bold text from Gemini look right).
export default function MessageBubble({ message, waiting }) {
  const isUser = message.role === "user";

  return (
    <div className={`bubble-row ${isUser ? "user" : "model"}`}>
      <div className="bubble">
        {waiting ? (
          <span className="typing">
            <span></span><span></span><span></span>
          </span>
        ) : isUser ? (
          message.text
        ) : (
          <ReactMarkdown>{message.text}</ReactMarkdown>
        )}
      </div>
    </div>
  );
}
