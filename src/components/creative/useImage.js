import { useEffect, useState, useSyncExternalStore } from "react";
import { SMALL_SIZE, fullSrc, smallSrc } from "../../lib/webp";
import { viewport } from "./viewport";

// How far past the small copy's size a piece may be drawn before it looks
// soft enough to fetch the full one.
const SLACK = 1.15;
const PAD = 200; // px around the window that counts as on screen

/**
 * The picture for a piece on the canvas: its small WebP copy, swapped for
 * the full one once it's zoomed in past what the small one can show and
 * is on screen. The swap waits until the full one has loaded, so the
 * picture never blanks, and it stays sharp after zooming back out. Falls
 * back to the original if a copy is missing.
 */
export function useCanvasImage(piece) {
  const { src, x, y, w, h } = piece;
  const needsFull = useSyncExternalStore(viewport.subscribe, () => {
    const { x: vx, y: vy, z } = viewport.get();
    const dpr = window.devicePixelRatio || 1;
    if (Math.max(w, h) * z * dpr <= SMALL_SIZE * SLACK) return false;
    const left = x * z + vx;
    const top = y * z + vy;
    return (
      left + w * z > -PAD &&
      top + h * z > -PAD &&
      left < window.innerWidth + PAD &&
      top < window.innerHeight + PAD
    );
  });
  return useImage(src, needsFull);
}

/**
 * `{ src, onError }` for an <img>: the small WebP copy of `src`, or the
 * full one once `wantFull` and it has loaded. Once full, stays full.
 */
export function useImage(src, wantFull) {
  const [full, setFull] = useState(null); // the src whose full copy is in
  const [broken, setBroken] = useState(null); // the src whose copies failed
  const isFull = full === src;

  useEffect(() => {
    if (!wantFull || isFull) return undefined;
    let cancelled = false;
    const image = new Image();
    image.src = fullSrc(src);
    image.decode().then(
      () => !cancelled && setFull(src),
      () => {}, // no full copy: keep the small one
    );
    return () => {
      cancelled = true;
    };
  }, [src, wantFull, isFull]);

  if (broken === src) return { src };
  return {
    src: isFull ? fullSrc(src) : smallSrc(src),
    onError: () => setBroken(src),
  };
}
