import { useSyncExternalStore } from "react";

export const ZOOM_MIN = 0.15;
export const ZOOM_MAX = 4;

const clampZoom = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

/**
 * Where the creative canvas is looking: the screen position of the world's
 * origin (x, y) and the zoom (z). Shared so the zoom control in the top bar
 * can read and drive the canvas on the page.
 */
let state = { x: 0, y: 0, z: 1 };
const listeners = new Set();
// Set by the canvas while it is on the page: how big the view is, what to
// fit, and whether to animate.
let host = null;

function emit() {
  listeners.forEach((l) => l(state));
}

export const viewport = {
  get: () => state,
  set(next) {
    state = { ...state, ...next, z: clampZoom(next.z ?? state.z) };
    emit();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  attach(h) {
    host = h;
    return () => {
      if (host === h) host = null;
    };
  },
  get active() {
    return host !== null;
  },

  /** Zoom to `z`, keeping the screen point (cx, cy) still. */
  zoomAt(z, cx, cy) {
    const nz = clampZoom(z);
    const k = nz / state.z;
    viewport.set({
      x: cx - (cx - state.x) * k,
      y: cy - (cy - state.y) * k,
      z: nz,
    });
  },

  // Commands for the zoom control and keyboard, about the middle of the view.
  zoomTo(z) {
    if (!host) return;
    const { w, h } = host.size();
    const nz = clampZoom(z);
    const k = nz / state.z;
    animateTo({
      x: w / 2 - (w / 2 - state.x) * k,
      y: h / 2 - (h / 2 - state.y) * k,
      z: nz,
    });
  },
  zoomIn: () => viewport.zoomTo(state.z * 1.5),
  zoomOut: () => viewport.zoomTo(state.z / 1.5),
  fit() {
    if (!host) return;
    const { w, h } = host.size();
    const b = host.bounds();
    const pad = 80;
    const z = clampZoom(
      Math.min((w - pad * 2) / b.width, (h - pad * 2) / b.height),
    );
    animateTo({
      x: w / 2 - (b.x + b.width / 2) * z,
      y: h / 2 - (b.y + b.height / 2) * z,
      z,
    });
  },
  /** Pan so the world point (wx, wy) is in the middle of the view. */
  centerOn(wx, wy) {
    if (!host) return;
    const { w, h } = host.size();
    animateTo({ x: w / 2 - wx * state.z, y: h / 2 - wy * state.z });
  },
};

let frame = 0;
function animateTo(target) {
  cancelAnimationFrame(frame);
  const from = state;
  const to = { ...state, ...target };
  if (host?.reduceMotion()) {
    viewport.set(to);
    return;
  }
  const start = performance.now();
  const DURATION = 240;
  const step = (now) => {
    const t = Math.min(1, (now - start) / DURATION);
    const e = 1 - Math.pow(1 - t, 3);
    viewport.set({
      x: from.x + (to.x - from.x) * e,
      y: from.y + (to.y - from.y) * e,
      z: from.z + (to.z - from.z) * e,
    });
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

/** Stop any zoom or pan animation, e.g. when the visitor grabs the canvas. */
export function stopAnimation() {
  cancelAnimationFrame(frame);
}

export function useZoom() {
  return useSyncExternalStore(viewport.subscribe, () => state.z);
}
