import { useEffect, useRef } from "react";
import { selection } from "./canvas/selection";
import { overview } from "./overview/overview";
import { viewport } from "./creative/viewport";

const SIZE = 20; // ruler thickness, px
const STEP = 100; // px between labels
const LABEL_GAP = 6; // least space between a label and a highlighted edge

/**
 * Figma-style rulers along the top and left of the window. 0,0 is the
 * top-left corner of the page's content column (marked `data-ruler-origin`),
 * and the vertical ruler scrolls with the page. When a card is selected, its
 * span is highlighted with its edge positions in the accent colour.
 * Numbers are page px, so they still mean the same thing zoomed out.
 * On the creative canvas, 0,0 is the canvas's own origin and the numbers
 * are canvas units, following its pan and zoom.
 *
 * Drawn on canvases and only redrawn when something it shows has changed.
 */
export default function Rulers() {
  const topRef = useRef(null);
  const leftRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    let lastKey = "";

    const paint = () => {
      // The creative canvas fills the window, so its view's x, y are
      // already screen positions.
      const view = viewport.active ? viewport.get() : null;
      const origin = view
        ? { left: view.x, top: view.y }
        : document
            .querySelector("[data-ruler-origin]")
            ?.getBoundingClientRect();
      if (!origin) return;
      const sel = selection.get()?.getBoundingClientRect() ?? null;
      // The viewport without the page's scrollbars, which take up space.
      const w = document.documentElement.clientWidth;
      const h = document.documentElement.clientHeight;
      const theme = document.documentElement.className;
      const accent = document.documentElement.dataset.accent;
      const scale = view ? view.z : overview.get();

      const key = [
        w,
        h,
        origin.left,
        origin.top,
        theme,
        accent,
        scale,
        sel && [sel.left, sel.top, sel.width, sel.height],
      ].join();
      if (key === lastKey) return;
      lastKey = key;

      const css = getComputedStyle(document.documentElement);
      const colors = {
        bg: css.getPropertyValue("--frame").trim(),
        line: css.getPropertyValue("--line").trim(),
        text: css.getPropertyValue("--muted").trim(),
        accent: css.getPropertyValue("--accent").trim(),
      };

      drawRuler(topRef.current, {
        length: w,
        origin: origin.left,
        band: sel && [sel.left, sel.right],
        colors,
        scale,
        vertical: false,
      });
      drawRuler(leftRef.current, {
        length: h,
        origin: origin.top,
        band: sel && [sel.top, sel.bottom],
        colors,
        scale,
        vertical: true,
      });
    };

    const draw = () => {
      frame = requestAnimationFrame(draw);
      paint();
    };

    // A theme switch repaints at once rather than on the next frame, so
    // the rulers change with the rest of the page.
    window.addEventListener("themechange", paint);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("themechange", paint);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none hidden md:block">
      <canvas
        ref={topRef}
        className="fixed top-0 left-0 z-40"
        style={{ height: SIZE }}
      />
      <canvas
        ref={leftRef}
        className="fixed top-0 left-0 z-40"
        style={{ width: SIZE }}
      />
      <div
        className="fixed top-0 left-0 z-40 border-r border-b border-line bg-frame"
        style={{ width: SIZE, height: SIZE }}
      />
    </div>
  );
}

function drawRuler(canvas, { length, origin, band, colors, scale, vertical }) {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const [cw, ch] = vertical ? [SIZE, length] : [length, SIZE];
  if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  // Draw both rulers the same way: x runs along the ruler and y measures
  // out from the edge that faces the page (the bottom of the top ruler, the
  // right side of the left one).
  if (vertical) {
    ctx.translate(SIZE, 0);
    ctx.rotate(Math.PI / 2);
  } else {
    ctx.translate(0, SIZE);
    ctx.scale(1, -1);
  }

  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, length, SIZE);
  ctx.fillStyle = colors.line;
  ctx.fillRect(0, 0, length, 1); // the edge facing the page

  if (band) {
    ctx.fillStyle = withAlpha(colors.accent, 0.14);
    ctx.fillRect(band[0], 0, band[1] - band[0], SIZE);
  }

  ctx.font = "10px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  // Undo the flip for text: upright on the top ruler, reading bottom-to-top
  // on the left one, like Figma's.
  const label = (text, at) => {
    ctx.save();
    ctx.translate(at, SIZE / 2 + 1);
    if (vertical) ctx.rotate(Math.PI);
    else ctx.scale(1, -1);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  // Where the selected card's edge numbers go: just inside the band, so the
  // edge line doesn't run through them, or outside if the band is too
  // narrow for both.
  const edges = band
    ? band.map((edge, i) => {
        const text = String(Math.round((edge - origin) / scale));
        return { edge, text, width: ctx.measureText(text).width, i };
      })
    : [];
  if (band) {
    const inside = band[1] - band[0] > edges[0].width + edges[1].width + 12;
    for (const e of edges) {
      const dir = (e.i === 0) === inside ? 1 : -1;
      e.at = e.edge + dir * (e.width / 2 + 3);
    }
  }

  // Numbers are page px, so zoomed out they spread further apart in page
  // terms; the step doubles until labels have room again.
  let step = STEP;
  while (step * scale < STEP * 0.6) step *= 2;
  const first = Math.floor(-origin / scale / step) * step;
  ctx.fillStyle = colors.text;
  for (let v = first; origin + v * scale < length + step * scale; v += step) {
    const at = Math.round(origin + v * scale) + 0.5;
    ctx.fillRect(at - 0.5, 0, 1, 4);
    const text = String(v);
    const half = ctx.measureText(text).width / 2;
    // Skip a regular label that would touch an edge line or number.
    const crowded = edges.some(
      (e) =>
        Math.abs(at - e.edge) < half + LABEL_GAP ||
        Math.abs(at - e.at) < half + e.width / 2 + LABEL_GAP,
    );
    if (!crowded) label(text, at);
  }

  ctx.fillStyle = colors.accent;
  for (const e of edges) {
    ctx.fillRect(Math.round(e.edge), 0, 1, SIZE);
    label(e.text, e.at);
  }
}

function withAlpha(hex, alpha) {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
