import api from "./api";

export const conversationService = {
  createOrGetDirect: (userId) => api.post("/chats", { userId }).then((r) => r.data),
  getMyConversations: () => api.get("/chats").then((r) => r.data),
  getById: (id) => api.get(`/chats/${id}`).then((r) => r.data),
  updateSettings: (id, settings) => api.put(`/chats/${id}/settings`, settings).then((r) => r.data),
  getMedia: (id, type) =>
    api.get(`/chats/${id}/media`, { params: type ? { type } : {} }).then((r) => r.data),
};
