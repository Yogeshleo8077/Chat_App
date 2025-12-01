// server.js
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import http from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import userRoutes from "./routes/userRoutes.js";

import Conversation from "./models/Conversation.js";
import Message from "./models/Message.js";

dotenv.config();

const app = express();

// Create HTTP server for Express + Socket.IO
const server = http.createServer(app);

// Socket.IO server
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Middlewares
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);

app.get("/", (req, res) => {
  res.send("API is running...");
});

// 🔵 Online users in-memory map: userId -> socketId
const onlineUsers = new Map();

// 🔐 Socket auth using JWT
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error("Not authorized, no token"));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.userId;
    next();
  } catch (err) {
    console.error("Socket auth error:", err.message);
    next(new Error("Invalid token"));
  }
});

// 🔌 Socket events
io.on("connection", (socket) => {
  const userId = socket.userId;
  console.log("User connected via socket:", userId, socket.id);

  // Save user as online
  onlineUsers.set(userId, socket.id);

  // Notify everyone of updated online users
  io.emit("online-users", Array.from(onlineUsers.keys()));

  socket.on("disconnect", () => {
    console.log("User disconnected:", userId);
    onlineUsers.delete(userId);
    io.emit("online-users", Array.from(onlineUsers.keys()));
  });

  // 💬 Real-time message send
  // payload: { to, text }
  socket.on("message:send", async ({ to, text }) => {
    try {
      if (!to || !text) return;

      const from = userId;

      // 1. Get or create conversation
      let convo = await Conversation.findOne({
        participants: { $all: [from, to] },
      });

      if (!convo) {
        convo = await Conversation.create({
          participants: [from, to],
        });
      }

      // 2. Save message to DB (status "sent" by default)
      let message = await Message.create({
        conversation: convo._id,
        sender: from,
        text,
        status: "sent",
      });

      // Convert to plain object to attach extra data
      message = message.toObject();
      message.conversation = convo._id;

      // 3. Emit message to sender (to update UI)
      io.to(socket.id).emit("message:new", message);

      // 4. Emit to receiver if online
      const receiverSocketId = onlineUsers.get(to);

      if (receiverSocketId) {
        // send message to receiver
        io.to(receiverSocketId).emit("message:new", message);

        // Mark as delivered in DB
        await Message.findByIdAndUpdate(message._id, { status: "delivered" });

        // Notify sender & receiver of status update
        io.to(socket.id).emit("message:delivered", {
          messageId: message._id,
        });
        io.to(receiverSocketId).emit("message:delivered", {
          messageId: message._id,
        });
      }
    } catch (err) {
      console.error("Socket message:send error:", err);
    }
  });

  // 🔴 NEW: Read receipts / seen status
  // When a user opens a conversation, frontend will emit:
  // socket.emit("conversation:seen", { conversationId })
  socket.on("conversation:seen", async ({ conversationId }) => {
    try {
      if (!conversationId) return;

      const viewerId = socket.userId; // user who is viewing/opening the chat

      // 1) Update all messages in this conversation:
      // - belonging to this conversation
      // - sent by the OTHER user
      // - currently "sent" or "delivered"
      await Message.updateMany(
        {
          conversation: conversationId,
          sender: { $ne: viewerId },
          status: { $in: ["sent", "delivered"] },
        },
        { status: "seen" }
      );

      // 2) Get the conversation participants
      const convo = await Conversation.findById(conversationId);
      if (!convo) return;

      // 3) Notify ALL participants that this conversation has been seen
      convo.participants.forEach((participantId) => {
        const idStr = participantId.toString();
        const participantSocketId = onlineUsers.get(idStr);
        if (participantSocketId) {
          io.to(participantSocketId).emit("conversation:seen", {
            conversationId,
          });
        }
      });
    } catch (err) {
      console.error("conversation:seen error:", err);
    }
  });
});

// Start server after DB connect
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server with Socket.IO running on port ${PORT}`);
  });
});
