import { useSyncExternalStore } from "react";

// Whether the Figma-style rulers are showing. Off unless a visitor turns
// them on (the ruler button in the top bar, or Shift+R as in Figma), and
// remembered between visits.

const KEY = "rulers";
const listeners = new Set();

let on = (() => {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
})();

export const rulers = {
  get: () => on,
  toggle() {
    on = !on;
    try {
      if (on) localStorage.setItem(KEY, "on");
      else localStorage.removeItem(KEY);
    } catch {
      // Private browsing: it still toggles, just for this visit.
    }
    listeners.forEach((l) => l());
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

export function useRulers() {
  return useSyncExternalStore(rulers.subscribe, rulers.get);
}
