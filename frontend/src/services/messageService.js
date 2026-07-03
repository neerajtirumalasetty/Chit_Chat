import api from "./api";

export const messageService = {
  send: ({ conversationId, text, replyTo, files, isVoiceNote, clientId }) => {
    
    const formData = new FormData();
    
    formData.append("conversationId", conversationId);

    if (text) formData.append("text", text);
    if (replyTo) formData.append("replyTo", replyTo);
    if (isVoiceNote) formData.append("voiceNote", "true");
    if (clientId) formData.append("clientId", clientId);

    (files || []).forEach((file) => formData.append("files", file));

    return api
      .post("/messages", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  forward: (messageId, conversationIds) =>
    api
      .post("/messages/forward", { messageId, conversationIds })
      .then((r) => r.data),

  getMessages: (conversationId, { before, limit = 30 } = {}) =>
    api
      .get(`/messages/${conversationId}`, { params: { before, limit } })
      .then((r) => r.data),

  search: (conversationId, q) =>
    api
      .get(`/messages/${conversationId}/search`, { params: { q } })
      .then((r) => r.data),

  edit: (id, text) => api.put(`/messages/${id}`, { text }).then((r) => r.data),

  delete: (id, mode = "me") =>
    api.delete(`/messages/${id}`, { params: { mode } }).then((r) => r.data),

  react: (id, emoji) =>
    api.post(`/messages/${id}/react`, { emoji }).then((r) => r.data),

  togglePin: (id) => api.put(`/messages/${id}/pin`).then((r) => r.data),

  toggleStar: (id) => api.put(`/messages/${id}/star`).then((r) => r.data),

  markRead: (conversationId) =>
    api.put(`/messages/${conversationId}/read`).then((r) => r.data),
};
