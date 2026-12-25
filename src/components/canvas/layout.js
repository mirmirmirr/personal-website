// Layout math for the canvas boards. Cards live on a column grid: a card's
// width is a whole number of columns, its height snaps to 8px, and cards are
// packed in reading order so they never overlap.

export const COLS = 6;
export const GAP = 16;
// Space between a frame's edge and the cards inside it.
export const FRAME_PADDING = 16;
export const SNAP = 8;
export const MIN_SPAN = 2;
export const MIN_H = 160;
export const MAX_H = 640;

// How cards move into new spots: quick, with a hint of settle.
export const SPRING = { type: "spring", duration: 0.4, bounce: 0.12 };

// Narrower than this, a board drops the grid and becomes a plain stack.
export const CANVAS_MIN_WIDTH = 680;

// The size a card jumps to when "expanded", and the size at which a card
// has room to show its full description.
export const EXPANDED = { span: 4, h: 400 };
const EXPANDED_MIN_W = 400;
const EXPANDED_MIN_H = 340;
const MEDIUM_MIN_H = 240;

/**
 * Pack cards into the grid in `order`. Each card goes in the leftmost spot
 * where its top edge sits highest (a skyline packer). Returns rects in px.
 */
export function pack(order, sizes, width) {
  const colW = (width - GAP * (COLS - 1)) / COLS;
  const tops = new Array(COLS).fill(0);
  const rects = [];

  for (const id of order) {
    const span = Math.min(sizes[id].span, COLS);
    const h = sizes[id].h;
    let col = 0;
    let top = Infinity;
    for (let c = 0; c <= COLS - span; c++) {
      const t = Math.max(...tops.slice(c, c + span));
      if (t < top) {
        top = t;
        col = c;
      }
    }
    for (let c = col; c < col + span; c++) tops[c] = top + h + GAP;
    rects.push({
      id,
      x: col * (colW + GAP),
      y: top,
      w: span * colW + (span - 1) * GAP,
      h,
    });
  }

  return { rects, height: Math.max(0, Math.max(...tops) - GAP), colW };
}

/**
 * Expand `id` and fold the other cards in its row into the columns it
 * leaves, stacked one above the other, so the row stays full instead of
 * leaving a gap. The cards fold in on whichever side the expanded card
 * isn't: to its right if it starts the row, otherwise to its left.
 * `fitH` is the height its expanded content needs, once measured: the card
 * grows to fit it rather than to a fixed size, but never gets shorter.
 * Returns the order and sizes to pack; nothing is stored, so expanding
 * another card puts this row back as it was.
 */
export function expandInRow(order, sizes, width, id, fitH) {
  const base = sizes[id];
  const span = expandedSpan(base);
  const h = clamp(
    Math.max(base.h, Math.ceil((fitH ?? EXPANDED.h) / SNAP) * SNAP),
    MIN_H,
    MAX_H,
  );
  const free = COLS - span;

  const { rects } = pack(order, sizes, width);
  const own = rects.find((r) => r.id === id);
  const row = rects
    .filter((r) => Math.abs(r.y - own.y) < 1)
    .sort((a, b) => a.x - b.x);
  const mates = row.filter((r) => r.id !== id).map((r) => r.id);

  // A card that already fills the row has nothing to fold in beside it.
  if (!mates.length || free < MIN_SPAN) {
    return { order, sizes: { ...sizes, [id]: { span, h } } };
  }

  // The folded cards split the expanded card's height between them, and the
  // expanded card matches their total exactly so the next row lines up.
  const n = mates.length;
  const mateH = Math.max(
    MIN_H,
    Math.floor((h - GAP * (n - 1)) / n / SNAP) * SNAP,
  );
  const fullH = Math.min(MAX_H, n * mateH + GAP * (n - 1));

  const next = { ...sizes, [id]: { span, h: fullH } };
  for (const m of mates) next[m] = { span: free, h: mateH };

  // The packer fills the leftmost highest spot, so the expanded card goes
  // first to sit on the left, or second (after one folded card) to sit on
  // the right with the rest stacking under that first one.
  const rest = order.filter((o) => o !== id);
  const at = rest.indexOf(mates[0]) + (row[0].id === id ? 0 : 1);
  rest.splice(at, 0, id);

  return { order: rest, sizes: next };
}

/** How many columns a card takes when expanded. */
export function expandedSpan(size) {
  return Math.min(COLS, Math.max(size.span, EXPANDED.span));
}

/** The pixel width of a card `span` columns wide. */
export function spanWidth(span, colW) {
  return span * colW + (span - 1) * GAP;
}

/** Convert a raw pixel size from a resize gesture into a snapped card size. */
export function snapSize(wPx, hPx, colW) {
  const span = Math.round((wPx + GAP) / (colW + GAP));
  return {
    span: clamp(span, MIN_SPAN, COLS),
    h: clamp(Math.round(hPx / SNAP) * SNAP, MIN_H, MAX_H),
  };
}

/**
 * The free (unsnapped) rect of a card being resized from `corner`: the
 * opposite corner stays put and the dragged one follows the pointer, kept
 * within the board and the size limits.
 */
export function resizeRect(start, corner, dx, dy, boardW, colW) {
  const minW = MIN_SPAN * colW + (MIN_SPAN - 1) * GAP;
  const fromLeft = corner.endsWith("left");
  const fromTop = corner.startsWith("top");

  const right = start.x + start.w;
  const maxW = fromLeft ? right : boardW - start.x;
  const w = clamp(start.w + (fromLeft ? -dx : dx), minW, maxW);

  const bottom = start.y + start.h;
  const maxH = fromTop ? Math.min(MAX_H, bottom) : MAX_H;
  const h = clamp(start.h + (fromTop ? -dy : dy), MIN_H, maxH);

  return {
    x: fromLeft ? right - w : start.x,
    y: fromTop ? bottom - h : start.y,
    w,
    h,
  };
}

/** How much a card of this size has room to show. */
export function tierFor(w, h) {
  if (w >= EXPANDED_MIN_W && h >= EXPANDED_MIN_H) return "expanded";
  if (h >= MEDIUM_MIN_H) return "medium";
  return "compact";
}

/** Move `id` to the position currently held by `targetId`. */
export function moveTo(order, id, targetId) {
  const index = order.indexOf(targetId);
  const next = order.filter((o) => o !== id);
  next.splice(index, 0, id);
  return next;
}

/**
 * A straight connector where the two cards share a row or column gutter
 * (which, on the grid, is most of the time), and a curve otherwise. Returns
 * the path, its midpoint for a label, and its endpoints.
 */
export function connectorPath(a, b) {
  const overlapX = [Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w)];
  const overlapY = [Math.max(a.y, b.y), Math.min(a.y + a.h, b.y + b.h)];
  const aBelow = a.y >= b.y + b.h;
  const bBelow = b.y >= a.y + a.h;

  if ((aBelow || bBelow) && overlapX[1] - overlapX[0] > 24) {
    const x = (overlapX[0] + overlapX[1]) / 2;
    const y1 = aBelow ? a.y : a.y + a.h;
    const y2 = aBelow ? b.y + b.h : b.y;
    return line(x, y1, x, y2);
  }

  const aRight = a.x >= b.x + b.w;
  const bRight = b.x >= a.x + a.w;
  if ((aRight || bRight) && overlapY[1] - overlapY[0] > 24) {
    const y = (overlapY[0] + overlapY[1]) / 2;
    const x1 = aRight ? a.x : a.x + a.w;
    const x2 = aRight ? b.x + b.w : b.x;
    return line(x1, y, x2, y);
  }

  // No shared gutter: curve between the nearest edges.
  const acx = a.x + a.w / 2;
  const acy = a.y + a.h / 2;
  const bcx = b.x + b.w / 2;
  const bcy = b.y + b.h / 2;
  const vertical = Math.abs(bcy - acy) > Math.abs(bcx - acx);
  let p1, p2;
  if (vertical) {
    const down = bcy > acy;
    p1 = [acx, down ? a.y + a.h : a.y];
    p2 = [bcx, down ? b.y : b.y + b.h];
  } else {
    const right = bcx > acx;
    p1 = [right ? a.x + a.w : a.x, acy];
    p2 = [right ? b.x : b.x + b.w, bcy];
  }
  const pull = Math.max(
    40,
    Math.abs(vertical ? p2[1] - p1[1] : p2[0] - p1[0]) / 2,
  );
  const c1 = vertical
    ? [p1[0], p1[1] + Math.sign(p2[1] - p1[1]) * pull]
    : [p1[0] + Math.sign(p2[0] - p1[0]) * pull, p1[1]];
  const c2 = vertical
    ? [p2[0], p2[1] - Math.sign(p2[1] - p1[1]) * pull]
    : [p2[0] - Math.sign(p2[0] - p1[0]) * pull, p2[1]];
  return {
    d: `M ${p1} C ${c1} ${c2} ${p2}`,
    start: p1,
    mid: [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2],
  };
}

function line(x1, y1, x2, y2) {
  return {
    d: `M ${x1} ${y1} L ${x2} ${y2}`,
    start: [x1, y1],
    mid: [(x1 + x2) / 2, (y1 + y2) / 2],
  };
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}
