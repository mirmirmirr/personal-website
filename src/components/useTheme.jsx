import { useState } from "react";

const root = document.documentElement;

export default function useTheme() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (root.classList.contains("dark")) return true;
    if (root.classList.contains("light")) return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const toggleTheme = () => {
    const next = !isDarkMode;
    switchTheme(next);
    setIsDarkMode(next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  return { isDarkMode, toggleTheme };
}

/**
 * Switch the whole page at once. Elements have their own colour transitions
 * (hover states and such) of different lengths, so left alone they'd change
 * one after another. Those are turned off for the switch, and where the
 * browser can, the old and new page crossfade as one picture instead.
 *
 * Both classes are set explicitly: the CSS falls back to the OS preference
 * unless `.light` is present, so removing `.dark` alone is not enough.
 */
function switchTheme(dark) {
  const apply = () => {
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
  };

  root.classList.add("theme-switching");
  const done = () => root.classList.remove("theme-switching");

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (document.startViewTransition && !reduceMotion) {
    document.startViewTransition(apply).finished.finally(done);
  } else {
    apply();
    // Let the new colours land before transitions come back.
    void root.offsetHeight;
    requestAnimationFrame(done);
  }
}
