import { useCallback, useState } from "react";
import { Rnd } from "react-rnd";
import { FrameIcon, LayoutIcon } from "@radix-ui/react-icons";
import { cn } from "../lib/classnames";
import useSelectable from "./canvas/useSelectable";

const CORNERS = [
  { top: -5, left: -5 },
  { top: -5, right: -5 },
  { bottom: -5, left: -5 },
  { bottom: -5, right: -5 },
];

/**
 * A free-floating selected frame: drag it (when `dragging`), resize it from
 * any edge or corner (when `resizable`), and "Tidy up" puts it back. It stays
 * inside the page so it can't be lost off-screen.
 *
 * With `selectable` it starts unselected, like any frame: hover outlines it,
 * clicking selects it (outline, handles, resizing) and clicking away or
 * Escape lets it go. Without it, it's always shown selected.
 */
export default function ResizableBox({
  children,
  dragging = true,
  resizable = true,
  width = "100%",
  height = "auto",
  label,
  selectable = false,
  className,
}) {
  const { ref: selectRef, selected } = useSelectable();
  const rndRef = useCallback(
    (rnd) => {
      const el = rnd?.getSelfElement() ?? null;
      // A frame for the overview zoom to land on.
      if (el) el.dataset.frame = "";
      selectRef(el);
    },
    [selectRef],
  );
  const active = !selectable || selected;
  const [size, setSize] = useState(null); // null: use the width/height props
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [live, setLive] = useState(null); // size readout while resizing

  const moved = size !== null || position.x !== 0 || position.y !== 0;

  const reset = () => {
    setSize(null);
    setPosition({ x: 0, y: 0 });
  };

  return (
    <Rnd
      ref={rndRef}
      bounds="body"
      cancel=".frame-control"
      disableDragging={!dragging}
      enableResizing={resizable && active}
      minWidth={320}
      minHeight={200}
      size={size ?? { width, height }}
      position={position}
      onDragStop={(_, d) => setPosition({ x: d.x, y: d.y })}
      onResizeStart={(_, __, ref) =>
        setLive({ w: ref.offsetWidth, h: ref.offsetHeight })
      }
      onResize={(_, __, ref, ___, pos) => {
        setLive({ w: ref.offsetWidth, h: ref.offsetHeight });
        setSize({ width: ref.offsetWidth, height: ref.offsetHeight });
        setPosition(pos);
      }}
      onResizeStop={() => setLive(null)}
      style={{ position: "relative" }}
      className={cn(
        "group/box border-2",
        active ? "border-accent" : "border-transparent hover:border-accent",
        className,
      )}
    >
      {label && (
        <span
          className={cn(
            "absolute -top-7 left-0 flex items-center gap-1.5 text-[13px] font-medium lowercase transition-colors",
            active ? "text-accent" : "text-muted group-hover/box:text-accent",
          )}
        >
          <FrameIcon aria-hidden="true" className="h-3.5 w-3.5" />
          {label}
        </span>
      )}
      {moved && (
        <button
          type="button"
          onClick={reset}
          className="frame-control absolute -top-9 right-0 flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-frame px-2 py-1 text-[12px] font-medium transition-colors hover:border-accent hover:text-accent"
        >
          <LayoutIcon aria-hidden="true" className="h-3.5 w-3.5" />
          Tidy up
        </button>
      )}

      <div className={size ? "h-full overflow-hidden" : undefined}>
        {children}
      </div>

      {active &&
        CORNERS.map((position, i) => (
          <div
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute h-2.5 w-2.5 border-[1.5px] border-accent bg-white"
            style={position}
          />
        ))}

      {live && (
        <span className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2 rounded-[3px] bg-accent px-1 py-px text-[11px] leading-4 font-medium whitespace-nowrap text-on-accent tabular-nums">
          {Math.round(live.w)} × {Math.round(live.h)}
        </span>
      )}
    </Rnd>
  );
}
