import API from "./http";

export const getConversationsApi = () => API.get("/messages/conversations");

export const getOrCreateConversationApi = (otherUserId) =>
  API.post("/messages/conversation", { otherUserId });

export const getMessagesApi = (conversationId) =>
  API.get(`/messages/${conversationId}`);

export const sendMessageApi = (conversationId, text) =>
  API.post("/messages", { conversationId, text });
