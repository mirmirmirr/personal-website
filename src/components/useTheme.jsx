import { useState } from "react";
import { flushSync } from "react-dom";

const root = document.documentElement;

export default function useTheme() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (root.classList.contains("dark")) return true;
    if (root.classList.contains("light")) return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const toggleTheme = () => {
    const next = !isDarkMode;
    // The toolbar's switch updates in the same moment as the page.
    switchTheme(next, () => flushSync(() => setIsDarkMode(next)));
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  return { isDarkMode, toggleTheme };
}

/**
 * Switch the whole page at once. Elements have their own colour transitions
 * (hover states and such) of different lengths, so left alone they'd change
 * one after another. Those are turned off for the switch, and where the
 * browser can, the old and new page crossfade as one picture instead.
 * Anything not coloured by CSS has to be updated inside the switch too:
 * `update` re-renders React, and "themechange" tells the rulers, which are
 * drawn on a canvas, to redraw right away.
 *
 * Both classes are set explicitly: the CSS falls back to the OS preference
 * unless `.light` is present, so removing `.dark` alone is not enough.
 */
function switchTheme(dark, update) {
  const apply = () => {
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
    update();
    window.dispatchEvent(new Event("themechange"));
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
