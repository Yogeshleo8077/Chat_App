import { useSocket } from "../context/SocketContext";

const Sidebar = ({ users, selectedUserId, onSelectUser }) => {
  const { onlineUsers } = useSocket();

  const isOnline = (userId) => onlineUsers.includes(userId);

  return (
    <div
      style={{
        width: "250px",
        borderRight: "1px solid #ddd",
        padding: "10px",
        overflowY: "auto",
      }}
    >
      <h3>Users</h3>
      {users.length === 0 && <p>No other users yet.</p>}

      {users.map((user) => (
        <div
          key={user._id}
          onClick={() => onSelectUser(user)}
          style={{
            padding: "8px",
            marginBottom: "4px",
            cursor: "pointer",
            borderRadius: "6px",
            backgroundColor:
              selectedUserId === user._id ? "#e0e0ff" : "transparent",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ fontWeight: "bold" }}>{user.name}</div>
            <div style={{ fontSize: "12px", color: "#555" }}>{user.email}</div>
          </div>
          <div
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "50%",
              backgroundColor: isOnline(user._id) ? "green" : "gray",
            }}
          ></div>
        </div>
      ))}
    </div>
  );
};

export default Sidebar;
