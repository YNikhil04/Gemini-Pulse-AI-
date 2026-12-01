// Left panel: "New chat" button + the list of saved chats (rename / delete).
export default function Sidebar({
  chats, activeChatId, open, disabled, onNew, onSelect, onRename, onDelete,
}) {
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <button className="new-chat" onClick={onNew} disabled={disabled}>
        + New chat
      </button>

      <ul className="chat-list">
        {chats.length === 0 && <li className="empty">No chats yet</li>}

        {chats.map((chat) => (
          <li
            key={chat._id}
            className={`chat-item ${chat._id === activeChatId ? "active" : ""}`}
          >
            <button
              className="chat-title"
              disabled={disabled}
              onClick={() => onSelect(chat._id)}
              title={chat.title}
            >
              {chat.title}
            </button>
            <button className="icon-btn" disabled={disabled} onClick={() => onRename(chat._id)} title="Rename">
              ✎
            </button>
            <button className="icon-btn" disabled={disabled} onClick={() => onDelete(chat._id)} title="Delete">
              🗑
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
