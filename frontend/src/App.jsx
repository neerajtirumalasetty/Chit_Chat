import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuthStore } from "./store/authStore";
import { useThemeStore } from "./store/themeStore";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ChatLayout from "./layouts/ChatLayout";
import ChatWindow from "./pages/ChatWindow";
import EmptyState from "./pages/EmptyState";
import SettingsPage from "./pages/SettingsPage";

function App() {
  const tryRestoreSession = useAuthStore((s) => s.tryRestoreSession);
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    tryRestoreSession();
  }, [tryRestoreSession]);

  return (
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          style: theme === "dark" ? { background: "#1f2937", color: "#f3f4f6" } : {},
        }}
      />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <ChatLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<EmptyState />} />
          <Route path="chat/:conversationId" element={<ChatWindow />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
