import { useSyncExternalStore } from "react";

/**
 * How far the scrolling pages (home, about) are zoomed out. At 1 they're
 * ordinary pages; below 1 the whole page shrinks into an overview of its
 * frames. It never zooms in past 1 (the browser's own zoom does that).
 *
 * Same commands as the creative canvas's `viewport`, so one zoom control
 * drives either. The page itself is drawn by <Overview>, which attaches
 * as the host while it's on screen.
 */

let z = 1;
const listeners = new Set();
// Set by <Overview>: draws a zoom with a content point pinned on screen,
// and knows the zoom that fits the whole page.
let host = null;
let frame = 0;

function emit() {
  listeners.forEach((l) => l(z));
}

function clamp(next) {
  const min = host ? host.fitZoom() : 1;
  return Math.min(1, Math.max(min, next));
}

export const overview = {
  get: () => z,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  attach(h) {
    host = h;
    return () => {
      if (host === h) {
        host = null;
        cancelAnimationFrame(frame);
        z = 1;
        emit();
      }
    };
  },
  get active() {
    return host !== null;
  },

  /**
   * Zoom to `next`. `anchor` says what stays put: the content point
   * `contentY` (in unzoomed page px) moves from screen y `from` to `to`.
   * By default the middle of the window stays still.
   */
  zoomTo(next, { anchor, animate = true } = {}) {
    if (!host) return;
    cancelAnimationFrame(frame);
    const target = clamp(next);
    const a = anchor ?? host.anchorAt(window.innerHeight / 2);
    const to = a.to ?? a.from;
    const start = z;

    const show = (zz, y) => {
      z = zz;
      host.draw(zz, a.contentY, y);
      emit();
    };

    if (!animate || host.reduceMotion() || target === start) {
      show(target, to);
      return;
    }
    const t0 = performance.now();
    const DURATION = 260;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / DURATION);
      const e = 1 - Math.pow(1 - t, 3);
      show(start + (target - start) * e, a.from + (to - a.from) * e);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  },
  zoomIn: () => overview.zoomTo(z * 1.5),
  zoomOut: () => overview.zoomTo(z / 1.5),
  fit: () => host && overview.zoomTo(host.fitZoom()),
};

export function useOverviewZoom() {
  return useSyncExternalStore(overview.subscribe, () => z);
}
