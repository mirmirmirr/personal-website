import { useCallback, useEffect, useRef } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { motion } from "motion/react";
import { EnterFullScreenIcon, ExitFullScreenIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import CommentPin from "./CommentPin";
import { INTERACTIVE } from "./dnd";
import { SPRING } from "./layout";

const INSTANT = { duration: 0 };

/**
 * One card on a canvas board. dnd-kit makes it draggable and a drop target;
 * motion springs it to wherever the packed layout puts it. While it is being
 * dragged it stays behind as the dashed outline of where it will land, and
 * a copy follows the pointer (see CardFace in the board's DragOverlay).
 *
 * `rect` is where it is drawn and `slot` is its packed spot; they differ only
 * while it is being resized.
 */
export default function CanvasCard({
  item,
  name,
  rect,
  slot = rect,
  tier,
  wide,
  selected,
  free,
  reduceMotion,
  renderContent,
  onSelect,
  onToggleExpand,
  onResizeStart,
  onHover,
}) {
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    setActivatorNodeRef,
    isDragging,
  } = useDraggable({
    id: item.id,
    attributes: { role: "group", roleDescription: "card" },
  });
  const { setNodeRef: setDropRef } = useDroppable({ id: item.id });

  const ref = useCallback(
    (node) => {
      setDragRef(node);
      setDropRef(node);
      setActivatorNodeRef(node);
    },
    [setDragRef, setDropRef, setActivatorNodeRef],
  );

  // A group isn't a toggle button, so drop dnd-kit's aria-pressed.
  const a11y = { ...attributes };
  delete a11y["aria-pressed"];

  return (
    <motion.div
      ref={ref}
      {...a11y}
      aria-label={name}
      initial={false}
      // left/top rather than x/y: dnd-kit measures cards ignoring transforms,
      // so a transform-positioned card would look to it like it sits at 0,0.
      animate={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
      transition={free || reduceMotion ? INSTANT : SPRING}
      onMouseDown={(e) => {
        // Keep a double-click from also selecting a word.
        if (e.detail > 1) e.preventDefault();
        listeners.onMouseDown(e);
      }}
      onKeyDown={(e) => {
        listeners.onKeyDown(e);
        if (e.defaultPrevented || e.target !== e.currentTarget) return;
        if (e.key === "Enter") {
          e.preventDefault();
          onToggleExpand();
        }
      }}
      onClick={(e) => {
        if (!e.target.closest(INTERACTIVE)) onSelect();
      }}
      onDoubleClick={(e) => {
        if (!e.target.closest(INTERACTIVE)) onToggleExpand();
      }}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={cn(
        "group/card absolute top-0 left-0 outline-none",
        free ? "z-40" : selected ? "z-30" : "z-10",
      )}
    >
      {isDragging ? (
        <div className="h-full w-full rounded-xl border-2 border-dashed border-blue/50 bg-blue/5" />
      ) : (
        <>
          <CardFace
            item={item}
            tier={tier}
            wide={wide}
            selected={selected}
            renderContent={renderContent}
          />
          {item.note && (
            <CommentPin text={item.note} className="-top-3.5 right-6" />
          )}
          {selected && (
            <SelectionChrome
              w={slot.w}
              h={slot.h}
              expanded={tier === "expanded"}
              onResizeStart={onResizeStart}
              onToggle={onToggleExpand}
            />
          )}
        </>
      )}
    </motion.div>
  );
}

/** The visible card: border, surface and content for its size tier. */
export function CardFace({
  item,
  tier,
  wide,
  selected,
  lifted,
  stacked = false,
  renderContent,
}) {
  return (
    <div
      className={cn(
        "h-full w-full overflow-hidden rounded-xl border-2 bg-card transition-[border-color,box-shadow]",
        selected || lifted
          ? "border-blue"
          : "border-line group-hover/card:border-blue/60 group-focus-visible/card:border-blue",
        lifted && "shadow-xl shadow-black/15",
      )}
    >
      <TierFade tier={tier}>
        {renderContent(item, { tier, wide, stacked })}
      </TierFade>
    </div>
  );
}

// Content fades in when a card crosses into a new size tier, instead of
// snapping to a new layout while the card is still moving. It doesn't fade
// on first render, so the page and a picked-up copy appear at once.
function TierFade({ tier, children }) {
  const previous = useRef(tier);
  const changed = previous.current !== tier;
  useEffect(() => {
    previous.current = tier;
  }, [tier]);

  return (
    <motion.div
      key={tier}
      className="h-full"
      initial={changed ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2, delay: 0.06 }}
    >
      {children}
    </motion.div>
  );
}

const CORNERS = [
  ["top-left", "-top-[7px] -left-[7px]", "nwse-resize"],
  ["top-right", "-top-[7px] -right-[7px]", "nesw-resize"],
  ["bottom-left", "-bottom-[7px] -left-[7px]", "nesw-resize"],
  ["bottom-right", "-bottom-[7px] -right-[7px]", "nwse-resize"],
];

function SelectionChrome({ w, h, expanded, onResizeStart, onToggle }) {
  return (
    <>
      {CORNERS.map(([corner, position, cursor]) => (
        <div
          key={corner}
          data-no-drag
          aria-hidden="true"
          onPointerDown={(e) => onResizeStart(e, corner, cursor)}
          className={cn(
            "absolute z-10 h-3.5 w-3.5 touch-none border-2 border-blue bg-frame",
            position,
          )}
          style={{ cursor }}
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
