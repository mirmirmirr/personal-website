import { useEffect, useState } from "react";

const root = document.documentElement;

export default function useTheme() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (root.classList.contains("dark")) return true;
    if (root.classList.contains("light")) return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  // Both classes are set explicitly: the CSS falls back to the OS preference
  // unless `.light` is present, so removing `.dark` alone is not enough.
  useEffect(() => {
    root.classList.toggle("dark", isDarkMode);
    root.classList.toggle("light", !isDarkMode);
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("theme", next ? "dark" : "light");
      return next;
    });
  };

  return { isDarkMode, toggleTheme };
}
