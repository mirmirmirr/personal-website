import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useReducedMotion } from "motion/react";
import { LayoutIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import Frame from "./Frame";
import CommentPin from "./CommentPin";
import Connector from "./Connector";
import CanvasCard, { CardFace, SelectionOutline } from "./CanvasCard";
import useElementWidth from "./useElementWidth";
import { trackPointer } from "./gesture";
import {
  CardMouseSensor,
  END_ID,
  INTERACTIVE,
  KeyboardSensor,
  announcements,
  cardCollision,
  keyboardCodes,
  keyboardStepper,
  screenReaderInstructions,
} from "./dnd";
import {
  CANVAS_MIN_WIDTH,
  COLS,
  FRAME_PADDING,
  GAP,
  expandInRow,
  expandedSpan,
  moveTo,
  pack,
  resizeRect,
  snapSize,
  spanWidth,
  tierFor,
} from "./layout";

const WIDE_MIN_W = 560;

/**
 * A frame of cards you can select, drag to reorder and resize by the corners.
 * Cards always stay packed on the column grid, so the board stays readable
 * however it is rearranged, and "Tidy up" puts everything back.
 *
 * Dragging (mouse and keyboard, with screen reader announcements) is
 * dnd-kit; resizing is our own pointer handling, since dnd-kit doesn't
 * resize; motion animates cards into place. On narrow screens the board is a
 * plain stack and a tap opens a card.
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
  const reduceMotion = useReducedMotion();

  const byId = useMemo(
    () => Object.fromEntries(items.map((i) => [i.id, i])),
    [items],
  );
  const defaultOrder = useMemo(() => items.map((i) => i.id), [items]);

  const [order, setOrder] = useState(defaultOrder);
  const [sizes, setSizes] = useState(defaults);
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [drag, setDrag] = useState(null); // { id, origin, delta }
  const [resizing, setResizing] = useState(null); // { id, x, y, w, h }
  const [opened, setOpened] = useState(() => new Set());
  // The one card expanded on this board. Its row-mates fold in beside it;
  // that's worked out at pack time, so `order` and `sizes` stay as they
  // were and expanding another card restores the first one's row.
  const [expanded, setExpanded] = useState(null);
  // A card that was expanded when a drag started keeps its expanded content
  // after the folded row becomes the real layout, until it's collapsed or
  // resized by hand.
  const [kept, setKept] = useState(null);
  // How tall the expanded card's content is, so it grows only as far as it
  // needs to. Measured before paint, so the card springs straight there.
  const [fit, setFit] = useState(null); // { id, h }
  const fitH = fit && fit.id === expanded ? fit.h : undefined;
  const onFit = useCallback(
    (h) =>
      setFit((f) =>
        f?.id === expanded && f.h === h ? f : { id: expanded, h },
      ),
    [expanded],
  );
  const colW = (width - GAP * (COLS - 1)) / COLS;
  const fitWidth =
    expanded != null ? spanWidth(expandedSpan(sizes[expanded]), colW) : 0;

  const arranged = useMemo(
    () =>
      canvas && expanded != null
        ? expandInRow(order, sizes, width, expanded, fitH)
        : { order, sizes },
    [canvas, expanded, order, sizes, width, fitH],
  );
  const layout = useMemo(
    () => (canvas ? pack(arranged.order, arranged.sizes, width) : null),
    [canvas, arranged, width],
  );
  const rectOf = useMemo(
    () => Object.fromEntries((layout?.rects ?? []).map((r) => [r.id, r])),
    [layout],
  );

  // dnd-kit and the resize handler run outside React's render cycle; give
  // them the current order and layout through refs.
  const orderRef = useRef(order);
  const layoutRef = useRef(layout);
  const sizesRef = useRef(sizes);
  const widthRef = useRef(width);
  const keyboardTarget = useRef(null);
  useEffect(() => {
    orderRef.current = order;
    layoutRef.current = layout;
    sizesRef.current = sizes;
    widthRef.current = width;
  }, [order, layout, sizes, width]);
  const commitOrder = (next) => {
    orderRef.current = next;
    setOrder(next);
  };

  const dnd = useMemo(() => {
    const getOrder = () => orderRef.current;
    const nameOf = (id) => getName(byId[id]);

    // A keyboard step: reorder now, and return the screen position of the
    // card's new spot so the lifted copy moves straight onto it.
    const planMove = (activeId, targetId) => {
      const next = moveTo(orderRef.current, activeId, targetId);
      orderRef.current = next;
      setOrder(next);
      keyboardTarget.current = targetId;
      const { rects } = pack(next, sizesRef.current, widthRef.current);
      const spot = rects.find((r) => r.id === activeId);
      const board = boardRef.current.getBoundingClientRect();
      return { x: board.left + spot.x, y: board.top + spot.y };
    };

    return {
      collision: cardCollision(getOrder, () => keyboardTarget.current),
      stepper: keyboardStepper(getOrder, planMove),
      accessibility: {
        announcements: announcements(nameOf, getOrder),
        screenReaderInstructions,
      },
    };
  }, [byId, getName]);

  const sensors = useSensors(
    useSensor(CardMouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      keyboardCodes,
      coordinateGetter: dnd.stepper,
    }),
  );

  const dirty =
    expanded != null ||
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
    commitOrder(defaultOrder);
    setSizes(defaults);
    setExpanded(null);
    setKept(null);
    setSelected(null);
  };

  // An expanded card fits its content, so it can be shorter than the size
  // that would show the full description by itself; it shows it anyway.
  const tierOf = (id, r) =>
    id === expanded || id === kept ? "expanded" : tierFor(r.w, r.h);

  // Expanding a card collapses whichever one was expanded before.
  const toggleExpand = (id) => {
    const r = rectOf[id];
    if (expanded === id) {
      setExpanded(null);
    } else if (r && tierOf(id, r) === "expanded") {
      // Made big by hand (or kept from an earlier expand): back to default.
      setSizes((s) => ({ ...s, [id]: defaults[id] }));
      if (kept === id) setKept(null);
    } else {
      setExpanded(id);
    }
    setSelected(id);
  };

  // Before a drag or resize, make the folded row the real layout, so the
  // gesture starts from exactly what's on screen and edits it directly.
  const settleExpanded = () => {
    if (expanded == null) return;
    commitOrder(arranged.order);
    sizesRef.current = arranged.sizes;
    setSizes(arranged.sizes);
    setKept(expanded);
    setExpanded(null);
  };

  // --- Dragging (dnd-kit) ---------------------------------------------------

  const orderAtDragStart = useRef(order);

  const onDragStart = ({ active }) => {
    settleExpanded();
    orderAtDragStart.current = orderRef.current;
    keyboardTarget.current = null;
    setSelected(active.id);
    setDrag({
      id: active.id,
      origin: rectOf[active.id],
      delta: { x: 0, y: 0 },
    });
  };

  const onDragMove = ({ delta }) => setDrag((d) => (d ? { ...d, delta } : d));

  const onDragOver = ({ active, over, activatorEvent }) => {
    // Keyboard steps reorder in planMove; this is for the pointer.
    if (!over || activatorEvent instanceof KeyboardEvent) return;
    const current = orderRef.current;
    commitOrder(
      over.id === END_ID
        ? [...current.filter((id) => id !== active.id), active.id]
        : moveTo(current, active.id, over.id),
    );
  };

  const onDragCancel = () => {
    commitOrder(orderAtDragStart.current);
    setDrag(null);
  };

  // --- Resizing (our own pointer handling) ----------------------------------

  // The card follows the pointer freely while a dashed outline shows the
  // snapped size and spot it will settle into on release.
  const startResize = (e, id, corner, cursor) => {
    e.stopPropagation();
    e.preventDefault();
    const start = rectOf[id];
    settleExpanded();
    // From here its size decides what it shows.
    setKept((k) => (k === id ? null : k));
    setSelected(id);
    setResizing({ id, ...start });

    trackPointer(e, {
      cursor,
      autoScroll: true,
      onMove: (dx, dy) => {
        const { colW } = layoutRef.current;
        const free = resizeRect(start, corner, dx, dy, width, colW);
        setResizing({ id, ...free });
        const next = snapSize(free.w, free.h, colW);
        setSizes((s) =>
          s[id].span === next.span && s[id].h === next.h
            ? s
            : { ...s, [id]: next },
        );
      },
      onEnd: () => setResizing(null),
    });
  };

  // --- Rendering ------------------------------------------------------------

  // Where a card is drawn right now, in board coordinates.
  const drawnRect = (id) => {
    if (drag?.id === id && drag.origin) {
      return {
        ...drag.origin,
        x: drag.origin.x + drag.delta.x,
        y: drag.origin.y + drag.delta.y,
      };
    }
    if (resizing?.id === id) return resizing;
    return rectOf[id];
  };

  const boardHeight = layout
    ? Math.max(layout.height, resizing ? resizing.y + resizing.h : 0)
    : undefined;

  // Height changes, like a card expanding, ease along with the cards. A CSS
  // transition rather than motion: it can't start from "auto", so the first
  // height (on load, or coming from the stacked layout) is simply set, and
  // nothing below the board slides down the page as it loads.
  const animateHeight = canvas && !resizing && !reduceMotion;

  const toggleOpened = (id) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const actions = !width ? null : canvas ? (
    dirty ? (
      <button
        type="button"
        onClick={tidyUp}
        className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-frame px-2 py-1 text-[12px] font-medium transition-colors hover:border-accent hover:text-accent"
      >
        <LayoutIcon aria-hidden="true" className="h-3.5 w-3.5" />
        Tidy up
      </button>
    ) : (
      <p className="text-[12px] text-muted">
        Drag to rearrange, double-click to expand
      </p>
    )
  ) : (
    <p className="text-[12px] text-muted">Tap a card to read more</p>
  );

  const activeSlot = drag && rectOf[drag.id];
  const resizeSlot = resizing && rectOf[resizing.id];

  return (
    <Frame label={label} actions={actions}>
      <div
        ref={boardRef}
        className={cn(
          "relative",
          animateHeight &&
            "transition-[height] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
        )}
        style={{ height: boardHeight ?? "auto" }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelected(null);
        }}
      >
        {canvas && (
          <DndContext
            sensors={sensors}
            collisionDetection={dnd.collision}
            measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
            accessibility={dnd.accessibility}
            onDragStart={onDragStart}
            onDragMove={onDragMove}
            onDragOver={onDragOver}
            onDragEnd={() => setDrag(null)}
            onDragCancel={onDragCancel}
          >
            {(drag || resizing) && <LayoutGrid colW={layout.colW} />}

            {expanded != null && (
              <FitMeasure key={expanded} width={fitWidth} onMeasure={onFit}>
                {renderContent(byId[expanded], {
                  tier: "expanded",
                  wide: fitWidth >= WIDE_MIN_W,
                  stacked: true,
                })}
              </FitMeasure>
            )}

            {resizeSlot && (
              <div
                aria-hidden="true"
                className="absolute top-0 left-0 rounded-xl border-2 border-dashed border-accent/50 bg-accent/5"
                style={{
                  transform: `translate(${resizeSlot.x}px, ${resizeSlot.y}px)`,
                  width: resizeSlot.w,
                  height: resizeSlot.h,
                }}
              />
            )}

            {items.map((item) => {
              const { id } = item;
              const slot = rectOf[id];
              return (
                <CanvasCard
                  key={id}
                  item={item}
                  name={getName(item)}
                  rect={resizing?.id === id ? resizing : slot}
                  slot={slot}
                  tier={tierOf(id, slot)}
                  wide={slot.w >= WIDE_MIN_W}
                  selected={selected === id}
                  free={resizing?.id === id}
                  interacting={Boolean(drag || resizing)}
                  inset={FRAME_PADDING}
                  reduceMotion={reduceMotion}
                  renderContent={renderContent}
                  onSelect={() => setSelected(id)}
                  onToggleExpand={() => toggleExpand(id)}
                  onResizeStart={(e, corner, cursor) =>
                    startResize(e, id, corner, cursor)
                  }
                  onHover={(on) =>
                    setHovered((h) => (on ? id : h === id ? null : h))
                  }
                />
              );
            })}

            <EndZone />

            {connectors.map((c) => (
              <Connector
                key={`${c.from}-${c.to}`}
                from={drawnRect(c.from)}
                to={drawnRect(c.to)}
                label={c.label}
                visible={[hovered, selected].some(
                  (id) => id === c.from || id === c.to,
                )}
              />
            ))}

            <DragOverlay
              dropAnimation={
                reduceMotion
                  ? null
                  : { duration: 240, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
              }
            >
              {activeSlot && (
                <div className="relative h-full w-full cursor-grabbing">
                  <SelectionOutline />
                  <CardFace
                    item={byId[drag.id]}
                    tier={tierOf(drag.id, activeSlot)}
                    wide={activeSlot.w >= WIDE_MIN_W}
                    lifted
                    renderContent={renderContent}
                  />
                </div>
              )}
            </DragOverlay>
          </DndContext>
        )}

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
                  <CardFace
                    item={item}
                    tier={open ? "expanded" : "medium"}
                    wide={false}
                    open={open}
                    stacked
                    renderContent={renderContent}
                  />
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

// An invisible copy of a card's expanded content at its expanded width, laid
// out at natural height (as on mobile) to find how tall the card should be.
// Watching it keeps the height right once images load.
function FitMeasure({ width, onMeasure, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    const report = () => onMeasure(node.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => observer.disconnect();
  }, [onMeasure]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      inert=""
      className="pointer-events-none invisible absolute top-0 left-0 border-2"
      style={{ width }}
    >
      {children}
    </div>
  );
}

// An invisible drop target for "past the last card"; the collision check
// decides when the pointer is there.
function EndZone() {
  const { setNodeRef } = useDroppable({ id: END_ID });
  return <div ref={setNodeRef} aria-hidden="true" className="hidden" />;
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
          className="h-full bg-accent/[0.06]"
          style={{ width: colW }}
        />
      ))}
    </div>
  );
}
