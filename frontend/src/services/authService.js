import api from "./api";

export const authService = {
  register: (data) => api.post("/auth/register", data).then((r) => r.data),
  login: (data) => api.post("/auth/login", data).then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  refresh: () => api.post("/auth/refresh").then((r) => r.data),
  getMe: () => api.get("/auth/me").then((r) => r.data),
  updateProfile: (data) => api.put("/auth/profile", data).then((r) => r.data),
  updateProfilePic: (profilePicUrl) =>
    api.put("/auth/profile-pic", { profilePicUrl }).then((r) => r.data),
  changePassword: (data) => api.put("/auth/change-password", data).then((r) => r.data),
};
