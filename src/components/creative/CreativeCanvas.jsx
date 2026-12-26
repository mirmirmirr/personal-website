import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useReducedMotion } from "motion/react";
import { stopAnimation, viewport } from "./viewport";
import { INTRO, LABEL_SPACE, mix, scatter } from "./scatter";
import Piece from "./Piece";
import StickerSheet from "./StickerSheet";
import Lightbox from "./Lightbox";
import LayoutSwitch from "./LayoutSwitch";

const DRAG_THRESHOLD = 5; // px a press can wander and still be a click
const DOT_GAP = 28; // the dot grid's spacing at 100%

/**
 * An endless desk of creative work: drag (or scroll) to move around, pinch
 * or ⌘/Ctrl-scroll to zoom, click a piece to see it large. The view lives in
 * `viewport` so the zoom control in the top bar can drive it too.
 *
 * Keyboard: Tab moves between pieces (the view follows), arrow keys pan,
 * + and - zoom, 0 goes to 100% and Shift+1 fits everything.
 *
 * A switch in the corner lays the work out either organized, a pile per
 * group, or mixed, everything shuffled together and spread apart. The
 * page starts mixed, and the choice is remembered for the next visit.
 */
export default function CreativeCanvas({ groups, intro }) {
  const rootRef = useRef(null);
  const worldRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(null);

  const [layout, setLayout] = useState(readLayout);
  const changeLayout = (next) => {
    setLayout(next);
    try {
      localStorage.setItem(LAYOUT_KEY, next);
    } catch {
      // private browsing and the like: just don't remember it
    }
  };

  const { groups: laid, bounds } = useMemo(
    () => (layout === "mixed" ? mix(groups) : scatter(groups)),
    [groups, layout],
  );
  const pieces = useMemo(() => laid.flatMap((g) => g.pieces), [laid]);

  // Paint the view: move and scale the world, and the dot grid with it.
  useLayoutEffect(() => {
    const paint = ({ x, y, z }) => {
      if (worldRef.current) {
        worldRef.current.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
      }
      const root = rootRef.current;
      if (root) {
        const gap = DOT_GAP * z;
        root.style.backgroundSize = `${gap}px ${gap}px`;
        root.style.backgroundPosition = `${x}px ${y}px`;
      }
    };
    paint(viewport.get());
    return viewport.subscribe(paint);
  }, []);

  // Start with the intro in the middle, a little zoomed out on phones.
  useLayoutEffect(() => {
    const { clientWidth: w, clientHeight: h } = rootRef.current;
    const z = w < 640 ? 0.55 : w < 1100 ? 0.8 : 1;
    viewport.set({ x: w / 2, y: h / 2, z });
  }, []);

  useEffect(
    () =>
      viewport.attach({
        size: () => ({
          w: rootRef.current.clientWidth,
          h: rootRef.current.clientHeight,
        }),
        bounds: () => bounds,
        reduceMotion: () => reduceMotion,
      }),
    [bounds, reduceMotion],
  );

  // Dragging with one pointer pans; two pointers pinch to zoom.
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const dragged = useRef(false);

  const onPointerDown = (e) => {
    // The lightbox sits inside the canvas; leave its clicks alone.
    if (e.button !== 0 || open) return;
    stopAnimation();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged.current = false;
    gesture.current = {
      start: { x: e.clientX, y: e.clientY },
      captured: false,
    };
  };

  const onPointerMove = (e) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const g = gesture.current;
    const next = { x: e.clientX, y: e.clientY };

    if (!g.captured) {
      const moved = Math.hypot(next.x - g.start.x, next.y - g.start.y);
      if (moved < DRAG_THRESHOLD && pointers.current.size < 2) return;
      // Only take the pointer once it's clearly a drag, so a plain click
      // still reaches the piece under it.
      rootRef.current.setPointerCapture(e.pointerId);
      g.captured = true;
      dragged.current = true;
    }

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.entries()].map(([id, p]) =>
        id === e.pointerId ? next : p,
      );
      const [pa, pb] = [...pointers.current.values()];
      const before = Math.hypot(pa.x - pb.x, pa.y - pb.y);
      const after = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const prevMid = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 };
      const { x, y } = viewport.get();
      viewport.set({ x: x + mid.x - prevMid.x, y: y + mid.y - prevMid.y });
      if (before > 0)
        viewport.zoomAt(viewport.get().z * (after / before), mid.x, mid.y);
    } else {
      const { x, y } = viewport.get();
      viewport.set({ x: x + next.x - prev.x, y: y + next.y - prev.y });
    }
    pointers.current.set(e.pointerId, next);
  };

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) gesture.current = null;
  };

  // A drag that ends over a piece shouldn't also open it.
  const onClickCapture = (e) => {
    if (dragged.current) {
      e.preventDefault();
      e.stopPropagation();
      dragged.current = false;
    }
  };

  // Scrolling pans; pinching on a trackpad (sent as Ctrl-scroll) or
  // ⌘/Ctrl-scrolling zooms about the pointer.
  useEffect(() => {
    const root = rootRef.current;
    const onWheel = (e) => {
      if (open) return;
      e.preventDefault();
      stopAnimation();
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? root.clientHeight : 1;
      const dx = e.deltaX * unit;
      const dy = e.deltaY * unit;
      const rect = root.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const z = viewport.get().z * Math.exp(-dy * 0.0085);
        viewport.zoomAt(z, e.clientX - rect.left, e.clientY - rect.top);
      } else {
        const { x, y } = viewport.get();
        viewport.set({ x: x - dx, y: y - dy });
      }
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [open]);

  // Keyboard panning and zooming, when nothing else wants the keys.
  useEffect(() => {
    const onKey = (e) => {
      if (open || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest?.("input, textarea, [contenteditable]")) return;
      const STEP = 80;
      const { x, y } = viewport.get();
      const pan = {
        ArrowLeft: [STEP, 0],
        ArrowRight: [-STEP, 0],
        ArrowUp: [0, STEP],
        ArrowDown: [0, -STEP],
      }[e.key];
      if (pan) {
        e.preventDefault();
        viewport.set({ x: x + pan[0], y: y + pan[1] });
      } else if (e.key === "+" || e.key === "=") viewport.zoomIn();
      else if (e.key === "-" || e.key === "_") viewport.zoomOut();
      else if (e.key === "0") viewport.zoomTo(1);
      else if (e.key === "!" && e.shiftKey) viewport.fit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Tabbing to a piece off screen brings it into view. The browser would
  // scroll the clipped container to reach it instead, so undo that.
  // Pieces settle in from the middle outward.
  const delayFor = (p) =>
    reduceMotion ? 0 : Math.min(1400, Math.hypot(p.x, p.y) * 0.5);

  const onFocusPiece = (piece) => (e) => {
    if (!e.target.matches(":focus-visible")) return;
    const r = e.target.getBoundingClientRect();
    const root = rootRef.current.getBoundingClientRect();
    const margin = 60;
    const inView =
      r.left >= root.left + margin &&
      r.right <= root.right - margin &&
      r.top >= root.top + margin &&
      r.bottom <= root.bottom - margin;
    if (!inView)
      viewport.centerOn(piece.x + piece.w / 2, piece.y + piece.h / 2);
  };
  const onScroll = (e) => {
    e.currentTarget.scrollTop = 0;
    e.currentTarget.scrollLeft = 0;
  };

  const step = useCallback(
    (dir) => {
      setOpen((cur) => {
        const i = pieces.findIndex((p) => p.src === cur?.src);
        return pieces[(i + dir + pieces.length) % pieces.length];
      });
    },
    [pieces],
  );

  return (
    <div
      ref={rootRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={onClickCapture}
      onScroll={onScroll}
      className="fixed inset-0 cursor-grab touch-none overflow-hidden select-none active:cursor-grabbing"
      style={{
        backgroundImage:
          "radial-gradient(circle, var(--line) 1.2px, transparent 1.3px)",
      }}
    >
      <div ref={worldRef} className="absolute top-0 left-0 origin-top-left">
        <div
          className="absolute flex flex-col items-center justify-center text-center"
          style={{
            left: -INTRO.width / 2,
            top: -INTRO.height / 2,
            width: INTRO.width,
            height: INTRO.height,
          }}
        >
          {intro}
        </div>

        {/* Keyed by the layout, so switching deals the pieces out afresh. */}
        {laid.map((g) => (
          <section key={`${layout}:${g.id}`} aria-label={g.label}>
            {!g.mixed && <GroupLabel group={g} />}
            {g.kind === "sticker" ? (
              <StickerSheet
                group={g}
                area={bounds}
                delay={delayFor}
                onOpen={setOpen}
                onFocusPiece={onFocusPiece}
              />
            ) : (
              g.pieces.map((p) => (
                <Piece
                  key={p.src}
                  piece={p}
                  delay={delayFor(p)}
                  onOpen={setOpen}
                  onFocus={onFocusPiece(p)}
                />
              ))
            )}
          </section>
        ))}
      </div>

      <LayoutSwitch value={layout} onChange={changeLayout} />

      <Lightbox piece={open} onClose={() => setOpen(null)} onStep={step} />
    </div>
  );
}

const LAYOUT_KEY = "creative-layout";

function readLayout() {
  try {
    return localStorage.getItem(LAYOUT_KEY) === "organized"
      ? "organized"
      : "mixed";
  } catch {
    return "mixed";
  }
}

// The group's name, and Miranda's handwritten note about it beside it.
function GroupLabel({ group }) {
  return (
    <div
      className="absolute"
      style={{ left: group.x, top: group.y - LABEL_SPACE, width: group.width }}
    >
      <h2 className="flex items-center gap-1.5 text-[13px] font-medium text-muted lowercase">
        <span aria-hidden="true">#</span>
        {group.label}
      </h2>
      {group.note && (
        <p className="mt-1.5 max-w-[34ch] -rotate-1 font-hand text-[19px] leading-snug text-accent">
          {group.note}
        </p>
      )}
    </div>
  );
}
