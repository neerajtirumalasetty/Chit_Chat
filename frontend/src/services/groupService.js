import api from "./api";

export const groupService = {
  create: (data) => api.post("/groups", data).then((r) => r.data),
  updateInfo: (id, data) => api.put(`/groups/${id}`, data).then((r) => r.data),
  addMembers: (id, userIds) => api.post(`/groups/${id}/members`, { userIds }).then((r) => r.data),
  removeMember: (id, userId) => api.delete(`/groups/${id}/members/${userId}`).then((r) => r.data),
  promoteAdmin: (id, userId) => api.put(`/groups/${id}/admins/${userId}`).then((r) => r.data),
  demoteAdmin: (id, userId) => api.delete(`/groups/${id}/admins/${userId}`).then((r) => r.data),
  joinViaInvite: (inviteCode) => api.get(`/groups/join/${inviteCode}`).then((r) => r.data),
  regenerateInviteLink: (id) =>
    api.post(`/groups/${id}/invite-link/regenerate`).then((r) => r.data),
};
