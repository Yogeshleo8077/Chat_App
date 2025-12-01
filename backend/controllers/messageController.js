import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

// POST /api/messages/conversation
// body: { otherUserId }
export const getOrCreateConversation = async (req, res) => {
  try {
    const { otherUserId } = req.body;
    const currentUserId = req.user._id;

    if (!otherUserId) {
      return res.status(400).json({ message: "otherUserId is required" });
    }

    let convo = await Conversation.findOne({
      participants: { $all: [currentUserId, otherUserId] },
    });

    if (!convo) {
      convo = await Conversation.create({
        participants: [currentUserId, otherUserId],
      });
    }

    res.json(convo);
  } catch (err) {
    console.error("getOrCreateConversation error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/messages/conversations
// get all conversations of logged-in user
export const getUserConversations = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    const conversations = await Conversation.find({
      participants: currentUserId,
    }).populate("participants", "name email");

    res.json(conversations);
  } catch (err) {
    console.error("getUserConversations error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/messages
// body: { conversationId, text }
export const sendMessage = async (req, res) => {
  try {
    const { conversationId, text } = req.body;

    if (!conversationId || !text) {
      return res
        .status(400)
        .json({ message: "conversationId and text are required" });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      text,
      status: "sent",
    });

    res.status(201).json(message);
  } catch (err) {
    console.error("sendMessage error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/messages/:conversationId
export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const messages = await Message.find({ conversation: conversationId })
      .sort("createdAt")
      .populate("sender", "name email");

    res.json(messages);
  } catch (err) {
    console.error("getMessages error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
