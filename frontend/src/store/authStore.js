import { create } from "zustand";
import { authService } from "../services/authService";
import { connectSocket, disconnectSocket } from "../services/socket";

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null, // deliberately never persisted to localStorage — see services/api.js
  isAuthChecked: false, // becomes true once the initial /auth/refresh-on-load attempt resolves
  isLoading: false,

  setAccessToken: (token) => set({ accessToken: token }),

  register: async (formData) => {
    set({ isLoading: true });
    try {
      const { user, accessToken } = await authService.register(formData);
      set({ user, accessToken, isLoading: false });
      connectSocket(accessToken);
      return { success: true };
    } catch (err) {
      set({ isLoading: false });
      return { success: false, message: err.response?.data?.message || "Registration failed" };
    }
  },

  login: async (formData) => {
    set({ isLoading: true });
    try {
      const { user, accessToken } = await authService.login(formData);
      set({ user, accessToken, isLoading: false });
      connectSocket(accessToken);
      return { success: true };
    } catch (err) {
      set({ isLoading: false });
      return { success: false, message: err.response?.data?.message || "Login failed" };
    }
  },

  // Called once on app load. Relies on the httpOnly refresh cookie (set during
  // a previous login) to silently re-establish a session — this is what makes
  // "persistent login" work without ever storing a token in localStorage.
  tryRestoreSession: async () => {
    try {
      const { accessToken } = await authService.refresh();
      const { user } = await authService.getMe();
      set({ user, accessToken, isAuthChecked: true });
      connectSocket(accessToken);
    } catch {
      set({ user: null, accessToken: null, isAuthChecked: true });
    }
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch {
      // even if the network call fails, clear local state so the UI doesn't get stuck
    }
    disconnectSocket();
    set({ user: null, accessToken: null });
  },

  updateUser: (partial) => set({ user: { ...get().user, ...partial } }),
}));
