import { useCallback, useEffect, useRef, useState } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { motion } from "motion/react";
import { EnterFullScreenIcon, ExitFullScreenIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import CommentPin from "./CommentPin";
import { INTERACTIVE } from "./dnd";
import { selection } from "./selection";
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
  interacting,
  inset,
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

  const nodeRef = useRef(null);
  const ref = useCallback(
    (node) => {
      nodeRef.current = node;
      setDragRef(node);
      setDropRef(node);
      setActivatorNodeRef(node);
    },
    [setDragRef, setDropRef, setActivatorNodeRef],
  );

  // Tell the rulers which card to highlight.
  useEffect(() => {
    const node = nodeRef.current;
    if (!selected || !node) return;
    selection.set(node);
    return () => selection.clear(node);
  }, [selected]);

  // Once a card opens up, bring all of it into view (clear of the toolbar),
  // after it has finished growing.
  const isExpanded = tier === "expanded";
  const wasExpanded = useRef(isExpanded);
  useEffect(() => {
    const opened = isExpanded && !wasExpanded.current;
    wasExpanded.current = isExpanded;
    if (!opened || !selected || interacting) return;
    const timer = setTimeout(
      () =>
        nodeRef.current?.scrollIntoView({
          block: "nearest",
          behavior: reduceMotion ? "auto" : "smooth",
        }),
      reduceMotion ? 0 : 450,
    );
    return () => clearTimeout(timer);
  }, [isExpanded, selected, interacting, reduceMotion]);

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
        "group/card absolute top-0 left-0 scroll-mt-20 scroll-mb-28 outline-none",
        free ? "z-40" : selected ? "z-30" : "z-10",
        // An open comment note sits above the connectors (z-50).
        "has-[[data-note-open]]:z-[60]",
      )}
    >
      {isDragging ? (
        <div className="h-full w-full rounded-xl border-2 border-dashed border-accent/50 bg-accent/5" />
      ) : (
        <>
          <CardFace
            item={item}
            tier={tier}
            wide={wide}
            renderContent={renderContent}
          />
          {!selected && !interacting && <HoverOutline />}
          {item.note && (
            <CommentPin text={item.note} className="-top-3.5 right-6" />
          )}
          {selected && (
            <SelectionChrome
              w={slot.w}
              h={slot.h}
              toLeft={rect.x + inset}
              toTop={rect.y + inset}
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

/**
 * The visible card: border, surface and content for its size tier. On the
 * canvas, hover and selection are drawn as separate outlines around it, the
 * way Figma does; `open` is the stacked (mobile) layout's own highlight.
 */
export function CardFace({
  item,
  tier,
  wide,
  open,
  lifted,
  stacked = false,
  renderContent,
}) {
  return (
    <div
      className={cn(
        "h-full w-full overflow-hidden rounded-xl border-2 bg-card transition-[border-color,box-shadow]",
        open
          ? "border-accent"
          : "border-line group-focus-visible/card:border-accent",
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

// Figma's hover box: a square outline on the card's bounds, drawn over its
// rounded border. Also shown for keyboard focus.
function HoverOutline() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 border-2 border-accent opacity-0 group-hover/card:opacity-100 group-focus-visible/card:opacity-100"
    />
  );
}

export function SelectionOutline() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 border-2 border-accent"
    />
  );
}

// Each handle is a small square on a corner, with a larger invisible hit area
// so it's easy to grab.
const CORNERS = [
  ["top-left", "-top-2.5 -left-2.5", "nwse-resize"],
  ["top-right", "-top-2.5 -right-2.5", "nesw-resize"],
  ["bottom-left", "-bottom-2.5 -left-2.5", "nesw-resize"],
  ["bottom-right", "-bottom-2.5 -right-2.5", "nwse-resize"],
];

function SelectionChrome({
  w,
  h,
  toLeft,
  toTop,
  expanded,
  onResizeStart,
  onToggle,
}) {
  return (
    <>
      <SelectionOutline />

      {/* Dashed guides out to the frame's edges. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-full border-t border-dashed border-accent"
        style={{ width: toLeft }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 border-l border-dashed border-accent"
        style={{ height: toTop }}
      />

      {CORNERS.map(([corner, position, cursor]) => (
        <div
          key={corner}
          data-no-drag
          aria-hidden="true"
          onPointerDown={(e) => onResizeStart(e, corner, cursor)}
          className={cn(
            "absolute z-10 flex h-5 w-5 touch-none items-center justify-center",
            position,
          )}
          style={{ cursor }}
        >
          <span className="h-2.5 w-2.5 border-[1.5px] border-accent bg-white" />
        </div>
      ))}

      <div
        data-no-drag
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-full left-1/2 z-10 mt-1.5 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap"
      >
        <span className="rounded-[3px] bg-accent px-1 py-px text-[11px] leading-4 font-medium text-on-accent tabular-nums">
          {Math.round(w)} × {h}
        </span>
        {/* The tip is placed against the row, which is centred on the card. */}
        <div className="group/expand">
          <button
            type="button"
            onClick={onToggle}
            aria-label={expanded ? "Collapse card" : "Expand card"}
            aria-describedby={TIP_ID}
            className="flex h-[18px] w-[18px] cursor-pointer items-center justify-center rounded-[3px] border border-line bg-frame text-muted transition-colors hover:border-accent hover:text-accent"
          >
            {expanded ? (
              <ExitFullScreenIcon aria-hidden="true" className="h-3 w-3" />
            ) : (
              <EnterFullScreenIcon aria-hidden="true" className="h-3 w-3" />
            )}
          </button>
          <ExpandTip label={expanded ? "Collapse" : "Expand"} />
        </div>
      </div>
    </>
  );
}

const TIP_ID = "card-expand-tip";
// The tip shows by itself the first time a card is selected, so people
// learn the double-click shortcut; after that only on hover or focus.
let tipShown = false;

function ExpandTip({ label }) {
  const [intro, setIntro] = useState(() => !tipShown);
  useEffect(() => {
    tipShown = true;
    if (!intro) return;
    const timer = setTimeout(() => setIntro(false), 2800);
    return () => clearTimeout(timer);
  }, [intro]);

  return (
    <span
      id={TIP_ID}
      role="tooltip"
      className={cn(
        "pointer-events-none absolute top-full left-1/2 mt-1.5 flex -translate-x-1/2 items-center gap-1.5 rounded-[4px] bg-neutral-900 px-1.5 py-0.5 text-[11px] leading-4 whitespace-nowrap text-white shadow-md transition-opacity duration-150 dark:bg-neutral-700",
        intro
          ? "opacity-100"
          : "opacity-0 group-hover/expand:opacity-100 group-hover/expand:delay-300 group-has-[:focus-visible]/expand:opacity-100",
      )}
    >
      {label}
      <span className="text-white/60">Double-click card</span>
    </span>
  );
}
