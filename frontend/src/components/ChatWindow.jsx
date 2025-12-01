// src/components/ChatWindow.jsx
import { useEffect, useRef } from "react";

const ChatWindow = ({ messages, currentUserId, activeUser }) => {
  const bottomRef = useRef(null);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]); // whenever messages change, scroll down

  if (!activeUser) {
    return (
      <div style={{ flex: 1, padding: "20px" }}>
        <h3>Select a user to start chatting</h3>
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        padding: "20px",
      }}
    >
      <div
        style={{
          borderBottom: "1px solid #ddd",
          marginBottom: "10px",
          paddingBottom: "10px",
        }}
      >
        <h3>Chat with {activeUser.name}</h3>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          marginBottom: "10px",
        }}
      >
        {messages.map((msg) => {
          const senderId =
            typeof msg.sender === "string" ? msg.sender : msg.sender?._id;
          const isMe = senderId === currentUserId;

          return (
            <div
              key={msg._id}
              style={{
                display: "flex",
                justifyContent: isMe ? "flex-end" : "flex-start",
                marginBottom: "6px",
              }}
            >
              <div
                style={{
                  maxWidth: "60%",
                  padding: "8px 12px",
                  borderRadius: "12px",
                  backgroundColor: isMe ? "#d1ffd6" : "#f1f1f1",
                  fontSize: "14px",
                }}
              >
                <div>{msg.text}</div>
                <div
                  style={{
                    fontSize: "10px",
                    textAlign: "right",
                    color: "#777",
                  }}
                >
                  {new Date(msg.createdAt).toLocaleTimeString()}{" "}
                  {isMe && msg.status && (
                    <span style={{ marginLeft: "4px" }}>
                      • {msg.status.toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Scroll target */}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default ChatWindow;
