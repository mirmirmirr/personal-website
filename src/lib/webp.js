// Where the WebP copies of a creative-page image live, next to the
// original. scripts/creative-images.mjs makes them.

export const SMALL_SIZE = 800; // px, longest side: sharp on the canvas at 100%
export const FULL_SIZE = 1920; // px, longest side: close-ups and the lightbox

const EXT = /\.(jpe?g|png)$/i;

/** The small copy, for the canvas. */
export const smallSrc = (src) => src.replace(EXT, ".sm.webp");

/** The full-size copy, for zooming in and the lightbox. */
export const fullSrc = (src) => src.replace(EXT, ".webp");
