import { useEffect, useRef } from "react";
import { selection } from "./canvas/selection";

const SIZE = 20; // ruler thickness, px
const STEP = 100; // px between labels
const EDGE_GAP = 28; // hide regular labels this close to a highlighted edge

/**
 * Figma-style rulers along the top and left of the window. 0,0 is the
 * top-left corner of the page's content column (marked `data-ruler-origin`),
 * and the vertical ruler scrolls with the page. When a card is selected, its
 * span is highlighted with its edge positions in blue.
 *
 * Drawn on canvases and only redrawn when something it shows has changed.
 */
export default function Rulers() {
  const topRef = useRef(null);
  const leftRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    let lastKey = "";

    const draw = () => {
      frame = requestAnimationFrame(draw);

      const origin = document
        .querySelector("[data-ruler-origin]")
        ?.getBoundingClientRect();
      if (!origin) return;
      const sel = selection.get()?.getBoundingClientRect() ?? null;
      // The viewport without the page's scrollbars, which take up space.
      const w = document.documentElement.clientWidth;
      const h = document.documentElement.clientHeight;
      const theme = document.documentElement.className;

      const key = [
        w,
        h,
        origin.left,
        origin.top,
        theme,
        sel && [sel.left, sel.top, sel.width, sel.height],
      ].join();
      if (key === lastKey) return;
      lastKey = key;

      const css = getComputedStyle(document.documentElement);
      const colors = {
        bg: css.getPropertyValue("--frame").trim(),
        line: css.getPropertyValue("--line").trim(),
        text: css.getPropertyValue("--muted").trim(),
        blue: css.getPropertyValue("--color-blue").trim(),
      };

      drawRuler(topRef.current, {
        length: w,
        origin: origin.left,
        band: sel && [sel.left, sel.right],
        colors,
        vertical: false,
      });
      drawRuler(leftRef.current, {
        length: h,
        origin: origin.top,
        band: sel && [sel.top, sel.bottom],
        colors,
        vertical: true,
      });
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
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

function drawRuler(canvas, { length, origin, band, colors, vertical }) {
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
    ctx.fillStyle = withAlpha(colors.blue, 0.14);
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

  const first = Math.floor(-origin / STEP) * STEP;
  ctx.fillStyle = colors.text;
  for (let v = first; origin + v < length + STEP; v += STEP) {
    const at = Math.round(origin + v) + 0.5;
    ctx.fillRect(at - 0.5, 0, 1, 4);
    const nearEdge =
      band &&
      (Math.abs(at - band[0]) < EDGE_GAP || Math.abs(at - band[1]) < EDGE_GAP);
    if (!nearEdge) label(String(v), at);
  }

  if (band) {
    ctx.fillStyle = colors.blue;
    // Tuck each edge's number just inside the band so the edge line doesn't
    // run through it; if the band is too narrow for both, put them outside.
    const texts = band.map((edge) => String(Math.round(edge - origin)));
    const widths = texts.map((t) => ctx.measureText(t).width);
    const inside = band[1] - band[0] > widths[0] + widths[1] + 12;
    band.forEach((edge, i) => {
      ctx.fillRect(Math.round(edge), 0, 1, SIZE);
      const dir = (i === 0) === inside ? 1 : -1;
      label(texts[i], edge + dir * (widths[i] / 2 + 3));
    });
  }
}

function withAlpha(hex, alpha) {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
