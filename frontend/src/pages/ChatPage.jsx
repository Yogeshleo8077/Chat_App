import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { getUsersApi } from "../api/userApi";
import { getOrCreateConversationApi, getMessagesApi } from "../api/messageApi";
import Sidebar from "../components/SideBar";
import ChatWindow from "../components/ChatWindow";
import MessageInput from "../components/MessageInput";

const ChatPage = () => {
  const { auth, logout } = useAuth();
  const { socket } = useSocket();

  const [users, setUsers] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const currentUserId = auth?.user?._id;

  // Load users for sidebar
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsersApi();
        setUsers(res.data);
      } catch (err) {
        console.error(err);
        alert(err.response?.data?.message || "Failed to load users");
      }
    };
    fetchUsers();
  }, []);

  // Handle selecting a user to chat with
  const handleSelectUser = async (user) => {
    setActiveUser(user);
    setMessages([]);
    setConversationId(null);
    setLoadingMessages(true);

    try {
      // 1. Get or create conversation via REST
      const convoRes = await getOrCreateConversationApi(user._id);
      const convo = convoRes.data;
      setConversationId(convo._id);

      // 2. Load previous messages
      const msgRes = await getMessagesApi(convo._id);
      setMessages(msgRes.data);

      // 3. Mark as seen via socket (when this user opens the chat)
      if (socket) {
        socket.emit("conversation:seen", { conversationId: convo._id });
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to load conversation");
    } finally {
      setLoadingMessages(false);
    }
  };

  // Send message via Socket.IO
  const handleSend = (text) => {
    if (!socket || !activeUser) return;

    socket.emit("message:send", {
      to: activeUser._id,
      text,
    });
    // We do NOT push immediately to state here,
    // we wait for "message:new" from backend for consistency.
  };

  // Listen for incoming messages & status updates
  useEffect(() => {
    if (!socket) return;

    // when new message arrives
    const onNewMessage = (msg) => {
      // 🔁 CHANGE: normalize conversation id so both string/ObjectId work
      const msgConversationId =
        typeof msg.conversation === "string"
          ? msg.conversation
          : msg.conversation?._id;

      // Only show messages for currently open conversation
      if (msgConversationId === conversationId) {
        setMessages((prev) => [...prev, msg]);
      }
    };

    // when backend marks it as delivered
    const onMessageDelivered = ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId ? { ...m, status: "delivered" } : m
        )
      );
    };

    // 🔴 NEW/CHANGED: when backend says "this conversation has been seen"
    // 🔴 SIMPLIFIED: when backend says "this conversation has been seen"
    // 🔴 SUPER SIMPLE: when backend says "this conversation has been seen"
    const onConversationSeen = ({ conversationId: seenId }) => {
      console.log("conversation:seen event received", {
        seenId,
        currentConversationId: conversationId,
      });

      // We know `messages` contains ONLY the current conversation,
      // so just update all sent/delivered to seen.
      setMessages((prev) =>
        prev.map((m) => {
          if (m.status === "sent" || m.status === "delivered") {
            return { ...m, status: "seen" };
          }
          return m;
        })
      );
    };

    socket.on("message:new", onNewMessage);
    socket.on("message:delivered", onMessageDelivered);
    socket.on("conversation:seen", onConversationSeen);

    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("message:delivered", onMessageDelivered);
      socket.off("conversation:seen", onConversationSeen);
    };
  }, [socket, conversationId, currentUserId]); // ✅ keep these deps

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Top bar */}
      <div
        style={{
          padding: "10px 20px",
          borderBottom: "1px solid #ddd",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <strong>Chat App</strong> | Logged in as {auth?.user?.name} (
          {auth?.user?.email})
        </div>
        <button onClick={logout}>Logout</button>
      </div>

      {/* Main layout */}
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        <Sidebar
          users={users}
          selectedUserId={activeUser?._id}
          onSelectUser={handleSelectUser}
        />

        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <ChatWindow
            messages={messages}
            currentUserId={currentUserId}
            activeUser={activeUser}
          />

          <MessageInput
            onSend={handleSend}
            disabled={!activeUser || loadingMessages || !socket}
          />
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
