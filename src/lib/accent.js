// The site's accent, which a visitor can change from the Fill field on the
// About page. One picked colour becomes the three the CSS uses: the fill
// (--color-lavender, behind black text), the deeper line-and-text accent
// for light mode, and the accent for dark mode. They're worked out in
// OKLCH so they keep the picked hue and stay readable whatever it is.
//
// The result is saved as CSS in localStorage; index.html puts it back
// before the first paint, so a reload doesn't flash lavender first.

export const DEFAULT_ACCENT = "#a7a8c6";

const COLOR_KEY = "accent";
const CSS_KEY = "accent-css";
const STYLE_ID = "accent-style";

// How the default lavender relates to its own deeper accent (#60629f):
// 0.22 darker and about twice as saturated.
const DEEPEN = 0.22;
const SATURATE = 2.2;

const listeners = new Set();

export function getAccent() {
  try {
    return localStorage.getItem(COLOR_KEY) ?? DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
}

/** Use `hex` across the site, or the default lavender when it's null. */
export function setAccent(hex) {
  const color = hex ? hex.toLowerCase() : DEFAULT_ACCENT;
  const css = color === DEFAULT_ACCENT ? "" : accentCss(color);

  let style = document.getElementById(STYLE_ID);
  if (css) {
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = css;
  } else {
    style?.remove();
  }
  // The rulers draw on a canvas, so they watch this to know to redraw.
  document.documentElement.dataset.accent = color;

  try {
    if (css) {
      localStorage.setItem(COLOR_KEY, color);
      localStorage.setItem(CSS_KEY, css);
    } else {
      localStorage.removeItem(COLOR_KEY);
      localStorage.removeItem(CSS_KEY);
    }
  } catch {
    // Private browsing: it still applies, just for this visit.
  }

  listeners.forEach((fn) => fn(color));
}

export function subscribeAccent(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** "#abc", "abc", "#aabbcc" or "aabbcc" as "#aabbcc", or null. */
export function parseHex(text) {
  const m = text.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return `#${h.toLowerCase()}`;
}

// html:root and html.dark outrank index.css's :root and .dark, whichever
// order the stylesheets end up in.
function accentCss(hex) {
  const { L, C, H } = toOklch(hex);
  const fill = fromOklch(clamp(L, 0.7, 0.92), C, H);
  const light = fromOklch(
    clamp(Math.min(L, 0.74) - DEEPEN, 0.3, 0.52),
    C * SATURATE,
    H,
  );
  const dark = fromOklch(clamp(L, 0.72, 0.92), C, H);

  return [
    `html:root { --color-lavender: ${fill}; --accent: ${light}; }`,
    `html.dark { --accent: ${dark}; }`,
    `@media (prefers-color-scheme: dark) { html:root:not(.light) { --accent: ${dark}; } }`,
  ].join("\n");
}

// --- OKLCH, from https://bottosson.github.io/posts/oklab/ ---

function toOklch(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
    toLinear(v / 255),
  );
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(a, bb), H: Math.atan2(bb, a) };
}

// Back to hex, giving up saturation (never lightness or hue) until the
// colour fits in sRGB.
function fromOklch(L, C, H) {
  let lo = 0;
  let hi = C;
  let rgb = oklchToRgb(L, 0, H);
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const test = oklchToRgb(L, mid, H);
    if (test.every((v) => v >= 0 && v <= 1)) {
      lo = mid;
      rgb = test;
    } else {
      hi = mid;
    }
  }
  const full = oklchToRgb(L, C, H);
  if (full.every((v) => v >= 0 && v <= 1)) rgb = full;
  return `#${rgb
    .map((v) =>
      Math.round(clamp(v, 0, 1) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function oklchToRgb(L, C, H) {
  const a = C * Math.cos(H);
  const b = C * Math.sin(H);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(toGamma);
}

function toLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function toGamma(c) {
  return c <= 0.0031308
    ? 12.92 * c
    : 1.055 * Math.sign(c) * Math.abs(c) ** (1 / 2.4) - 0.055;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
