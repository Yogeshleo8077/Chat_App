import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import {
  getOrCreateConversation,
  getUserConversations,
  sendMessage,
  getMessages,
} from "../controllers/messageController.js";

const router = express.Router();

router.use(protect);

router.get("/conversations", getUserConversations);
router.post("/conversation", getOrCreateConversation);

router.post("/", sendMessage);
router.get("/:conversationId", getMessages);

export default router;
