import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  EnterFullScreenIcon,
  ExitFullScreenIcon,
  LayoutIcon,
} from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import Frame from "./Frame";
import CommentPin from "./CommentPin";
import useElementWidth from "./useElementWidth";
import {
  CANVAS_MIN_WIDTH,
  COLS,
  EXPANDED,
  GAP,
  connectorPath,
  moveTo,
  pack,
  snapSize,
  tierFor,
} from "./layout";

const INTERACTIVE = "a, button, [data-no-drag]";
const WIDE_MIN_W = 560;

/**
 * A frame of cards you can select, drag to reorder and resize by the corners.
 * Cards always stay packed on the column grid, so the board stays readable
 * however it is rearranged, and "Tidy up" puts everything back.
 *
 * On narrow screens it is a plain stack and a tap opens a card.
 */
export default function CanvasBoard({
  label,
  items,
  defaults,
  getName,
  renderContent,
  connectors = [],
}) {
  const boardRef = useRef(null);
  const width = useElementWidth(boardRef);
  const canvas = width >= CANVAS_MIN_WIDTH;

  const defaultOrder = useMemo(() => items.map((i) => i.id), [items]);
  const [order, setOrder] = useState(defaultOrder);
  const [sizes, setSizes] = useState(defaults);
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [drag, setDrag] = useState(null);
  const [resizing, setResizing] = useState(null);
  const [opened, setOpened] = useState(() => new Set());

  const layout = useMemo(
    () => (canvas ? pack(order, sizes, width) : null),
    [canvas, order, sizes, width],
  );
  const rectOf = useMemo(
    () => Object.fromEntries((layout?.rects ?? []).map((r) => [r.id, r])),
    [layout],
  );

  // Gesture handlers run outside React's render cycle; give them the latest
  // layout without re-binding listeners mid-gesture.
  const layoutRef = useRef(layout);
  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  const dirty =
    order.some((id, i) => id !== defaultOrder[i]) ||
    defaultOrder.some(
      (id) =>
        sizes[id].span !== defaults[id].span || sizes[id].h !== defaults[id].h,
    );

  useEffect(() => {
    const onPointerDown = (e) => {
      if (!boardRef.current?.contains(e.target)) setSelected(null);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const tidyUp = () => {
    setOrder(defaultOrder);
    setSizes(defaults);
    setSelected(null);
  };

  const toggleExpand = (id) => {
    const r = rectOf[id];
    const isExpanded = r && tierFor(r.w, r.h) === "expanded";
    setSizes((s) => ({
      ...s,
      [id]: isExpanded
        ? defaults[id]
        : {
            span: Math.max(s[id].span, EXPANDED.span),
            h: Math.max(s[id].h, EXPANDED.h),
          },
    }));
    setSelected(id);
  };

  const track = (onMove, onEnd) => {
    const end = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      document.body.style.userSelect = "";
      onEnd();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const startDrag = (e, id) => {
    if (e.button !== 0 || e.target.closest(INTERACTIVE)) return;
    const start = rectOf[id];
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    let lastSwap = null;

    track(
      (ev) => {
        const dx = ev.clientX - sx;
        const dy = ev.clientY - sy;
        if (!moved) {
          if (Math.hypot(dx, dy) < 4) return;
          moved = true;
          document.body.style.userSelect = "none";
          window.getSelection()?.removeAllRanges();
          setSelected(id);
        }
        setDrag({ id, x: start.x + dx, y: start.y + dy });

        // Reorder as the pointer passes over another card. Remember the last
        // swap so a card of a different size can't flip back and forth.
        const board = boardRef.current.getBoundingClientRect();
        const px = ev.clientX - board.left;
        const py = ev.clientY - board.top;
        const hit = layoutRef.current.rects.find(
          (r) =>
            r.id !== id &&
            px >= r.x &&
            px <= r.x + r.w &&
            py >= r.y &&
            py <= r.y + r.h,
        );
        if (!hit) {
          lastSwap = null;
        } else if (hit.id !== lastSwap) {
          lastSwap = hit.id;
          setOrder((o) => moveTo(o, id, hit.id));
        }
      },
      () => {
        if (moved) setDrag(null);
        else setSelected(id);
      },
    );
  };

  const startResize = (e, id, corner) => {
    e.stopPropagation();
    e.preventDefault();
    const start = rectOf[id];
    const sx = e.clientX;
    const sy = e.clientY;
    const xDir = corner.endsWith("right") ? 1 : -1;
    const yDir = corner.startsWith("bottom") ? 1 : -1;
    setSelected(id);
    setResizing(id);
    document.body.style.userSelect = "none";

    track(
      (ev) => {
        const next = snapSize(
          start.w + xDir * (ev.clientX - sx),
          start.h + yDir * (ev.clientY - sy),
          layoutRef.current.colW,
        );
        setSizes((s) =>
          s[id].span === next.span && s[id].h === next.h
            ? s
            : { ...s, [id]: next },
        );
      },
      () => setResizing(null),
    );
  };

  const toggleOpened = (id) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const displayRect = (id) =>
    drag?.id === id ? { ...rectOf[id], x: drag.x, y: drag.y } : rectOf[id];

  const boardHeight = layout
    ? Math.max(layout.height, drag ? drag.y + rectOf[drag.id].h : 0)
    : undefined;

  const actions = !width ? null : canvas ? (
    dirty ? (
      <button
        type="button"
        onClick={tidyUp}
        className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-frame px-2 py-1 text-[12px] font-medium transition-colors hover:border-blue hover:text-blue"
      >
        <LayoutIcon aria-hidden="true" className="h-3.5 w-3.5" />
        Tidy up
      </button>
    ) : (
      <p className="text-[12px] text-muted">
        Drag cards around, or select one to resize it
      </p>
    )
  ) : (
    <p className="text-[12px] text-muted">Tap a card to read more</p>
  );

  return (
    <Frame label={label} actions={actions}>
      <div
        ref={boardRef}
        className={cn(
          "relative",
          !drag && !resizing && "transition-[height] duration-300 ease-out",
        )}
        style={{ height: boardHeight }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelected(null);
        }}
      >
        {canvas && (drag || resizing) && <LayoutGrid colW={layout.colW} />}

        {canvas &&
          items.map((item) => {
            const { id } = item;
            const r = rectOf[id];
            const pos = displayRect(id);
            const isDragging = drag?.id === id;
            const isSelected = selected === id;
            const tier = tierFor(r.w, r.h);

            return (
              <div key={id} className="contents">
                {isDragging && (
                  <div
                    aria-hidden="true"
                    className="absolute top-0 left-0 rounded-xl border-2 border-dashed border-blue/50 bg-blue/5 transition-transform duration-300 ease-out"
                    style={{
                      transform: `translate(${r.x}px, ${r.y}px)`,
                      width: r.w,
                      height: r.h,
                    }}
                  />
                )}
                <div
                  role="group"
                  aria-label={getName(item)}
                  tabIndex={0}
                  onPointerDown={(e) => startDrag(e, id)}
                  onDoubleClick={(e) => {
                    if (!e.target.closest(INTERACTIVE)) toggleExpand(id);
                  }}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleExpand(id);
                    }
                  }}
                  onMouseEnter={() => setHovered(id)}
                  onMouseLeave={() => setHovered((h) => (h === id ? null : h))}
                  className={cn(
                    "group/card absolute top-0 left-0 outline-none",
                    isDragging
                      ? "z-40 cursor-grabbing"
                      : "cursor-grab active:cursor-grabbing",
                    !isDragging &&
                      resizing !== id &&
                      "transition-[transform,width,height] duration-300 ease-out motion-reduce:transition-none",
                    !isDragging && (isSelected ? "z-30" : "z-10"),
                  )}
                  style={{
                    transform: `translate(${pos.x}px, ${pos.y}px)`,
                    width: r.w,
                    height: r.h,
                  }}
                >
                  <div
                    className={cn(
                      "h-full w-full overflow-hidden rounded-xl border-2 bg-card transition-[border-color,box-shadow]",
                      isSelected
                        ? "border-blue"
                        : "border-line group-hover/card:border-blue/60 group-focus-visible/card:border-blue",
                      isDragging && "shadow-xl shadow-black/10",
                    )}
                  >
                    {renderContent(item, {
                      tier,
                      wide: r.w >= WIDE_MIN_W,
                      stacked: false,
                    })}
                  </div>
                  {item.note && (
                    <CommentPin text={item.note} className="-top-3.5 right-6" />
                  )}
                  {isSelected && !isDragging && (
                    <SelectionChrome
                      w={r.w}
                      h={r.h}
                      expanded={tier === "expanded"}
                      onResizeStart={(e, corner) => startResize(e, id, corner)}
                      onToggle={() => toggleExpand(id)}
                    />
                  )}
                </div>
              </div>
            );
          })}

        {canvas &&
          connectors.map((c) => (
            <Connector
              key={`${c.from}-${c.to}`}
              from={displayRect(c.from)}
              to={displayRect(c.to)}
              label={c.label}
              visible={[hovered, selected].some(
                (id) => id === c.from || id === c.to,
              )}
            />
          ))}

        {!canvas && width > 0 && (
          <div className="flex flex-col gap-4">
            {items.map((item) => {
              const open = opened.has(item.id);
              return (
                <div
                  key={item.id}
                  role="group"
                  aria-label={getName(item)}
                  aria-expanded={open}
                  tabIndex={0}
                  onClick={(e) => {
                    if (!e.target.closest(INTERACTIVE)) toggleOpened(item.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleOpened(item.id);
                    }
                  }}
                  className="group/card relative cursor-pointer outline-none"
                >
                  <div
                    className={cn(
                      "overflow-hidden rounded-xl border-2 bg-card transition-colors",
                      open
                        ? "border-blue"
                        : "border-line group-focus-visible/card:border-blue",
                    )}
                  >
                    {renderContent(item, {
                      tier: open ? "expanded" : "medium",
                      wide: false,
                      stacked: true,
                    })}
                  </div>
                  {item.note && (
                    <CommentPin text={item.note} className="-top-3.5 right-6" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Frame>
  );
}

const CORNERS = [
  ["top-left", "-top-[7px] -left-[7px] cursor-nwse-resize"],
  ["top-right", "-top-[7px] -right-[7px] cursor-nesw-resize"],
  ["bottom-left", "-bottom-[7px] -left-[7px] cursor-nesw-resize"],
  ["bottom-right", "-bottom-[7px] -right-[7px] cursor-nwse-resize"],
];

function SelectionChrome({ w, h, expanded, onResizeStart, onToggle }) {
  return (
    <>
      {CORNERS.map(([corner, position]) => (
        <div
          key={corner}
          data-no-drag
          aria-hidden="true"
          onPointerDown={(e) => onResizeStart(e, corner)}
          className={cn(
            "absolute z-10 h-3.5 w-3.5 touch-none border-2 border-blue bg-frame",
            position,
          )}
        />
      ))}
      <div
        data-no-drag
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-full left-1/2 z-10 mt-2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap"
      >
        <span className="rounded bg-blue px-1.5 py-px text-[11px] font-medium text-white tabular-nums">
          {Math.round(w)} × {h}
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="flex cursor-pointer items-center gap-1 rounded border border-line bg-frame px-1.5 py-px text-[11px] transition-colors hover:border-blue hover:text-blue"
        >
          {expanded ? (
            <ExitFullScreenIcon aria-hidden="true" className="h-3 w-3" />
          ) : (
            <EnterFullScreenIcon aria-hidden="true" className="h-3 w-3" />
          )}
          {expanded ? "Collapse" : "Expand"}
        </button>
      </div>
    </>
  );
}

// Column guides shown while dragging or resizing, like a Figma layout grid.
function LayoutGrid({ colW }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex"
      style={{ gap: GAP }}
    >
      {Array.from({ length: COLS }, (_, i) => (
        <div
          key={i}
          className="h-full bg-blue/[0.06]"
          style={{ width: colW }}
        />
      ))}
    </div>
  );
}

// A prototype-style noodle between two cards. Like Figma, it only shows
// while one of its ends is hovered or selected.
function Connector({ from, to, label, visible }) {
  const markerId = useId().replace(/:/g, "");
  const { d, start, mid } = connectorPath(from, to);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-50 transition-opacity duration-200",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-blue)" />
          </marker>
        </defs>
        <path
          d={d}
          fill="none"
          stroke="var(--color-blue)"
          strokeWidth="2"
          markerEnd={`url(#${markerId})`}
        />
        <circle
          cx={start[0]}
          cy={start[1]}
          r="4"
          fill="var(--color-blue)"
          stroke="var(--frame)"
          strokeWidth="2"
        />
      </svg>
      {label && (
        <span
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue px-2 py-0.5 text-[11px] font-medium text-white"
          style={{ left: mid[0], top: mid[1] }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
