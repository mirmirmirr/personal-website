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
 * Switch the whole page at once, in a single frame. Elements have their own
 * colour transitions (hover states and such) of different lengths, so left
 * alone they'd change one after another; those are turned off for the
 * switch. It doesn't crossfade either: halfway through a fade, dark text on
 * light and light text on dark both blur into the same grey, so text seems
 * to vanish and arrive after everything else.
 *
 * Anything not coloured by CSS is updated in the same moment: `update`
 * re-renders React, and "themechange" tells the rulers, which are drawn on
 * a canvas, to redraw right away.
 *
 * Both classes are set explicitly: the CSS falls back to the OS preference
 * unless `.light` is present, so removing `.dark` alone is not enough.
 */
function switchTheme(dark, update) {
  root.classList.add("theme-switching");
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", !dark);
  update();
  window.dispatchEvent(new Event("themechange"));
  // Let the new colours land before transitions come back.
  void root.offsetHeight;
  requestAnimationFrame(() => root.classList.remove("theme-switching"));
}
