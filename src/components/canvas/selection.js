// The element currently selected on any canvas board, so the rulers can
// highlight its edges. One selection at a time across the page, like Figma.

let current = null;
const listeners = new Set();

export const selection = {
  get: () => current,
  set(el) {
    if (el === current) return;
    current = el;
    listeners.forEach((l) => l());
  },
  // Only clear if `el` is still the selection; another board may have taken
  // over in the meantime.
  clear(el) {
    if (current === el) selection.set(null);
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
