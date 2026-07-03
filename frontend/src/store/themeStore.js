import { create } from "zustand";

const getInitialTheme = () => {
  const stored = localStorage.getItem("theme");
  if (stored === "dark" || stored === "light") return stored;
  // Fall back to the user's OS-level preference on first visit
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const applyThemeClass = (theme) => {
  document.documentElement.classList.toggle("dark", theme === "dark");
};

const initial = getInitialTheme();
applyThemeClass(initial);

export const useThemeStore = create((set, get) => ({
  theme: initial,

  toggleTheme: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    applyThemeClass(next);
    set({ theme: next });
  },
}));
