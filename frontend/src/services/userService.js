import api from "./api";

export const userService = {
  search: (q) => api.get("/users/search", { params: { q } }).then((r) => r.data),
  getById: (id) => api.get(`/users/${id}`).then((r) => r.data),
  block: (id) => api.post(`/users/${id}/block`).then((r) => r.data),
  unblock: (id) => api.post(`/users/${id}/unblock`).then((r) => r.data),
  getBlocked: () => api.get("/users/blocked").then((r) => r.data),
};
