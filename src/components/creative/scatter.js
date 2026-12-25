/**
 * Lays the creative work out like things spread across a desk: each group
 * is a loose pile around the intro, and every piece is tilted a little. The randomness is seeded by each image's path, so
 * the layout is the same on every visit and adding a piece only moves its
 * own group.
 *
 * All positions are in world pixels with the intro centred on (0, 0).
 */

// Drawn width of each kind of piece, before adjusting for its shape.
const BASE = { paper: 270, print: 270, sticker: 170, polaroid: 250 };
// How far each kind may tilt either way, in degrees.
const TILT = { paper: 6, print: 4, sticker: 14, polaroid: 7 };
// How far pieces of each kind may overlap, and the most space between them.
const OVERLAP = { paper: 26, print: 22, sticker: 46, polaroid: 30 };
const GAP = 34;
// Room under a piece for its caption.
const CAPTION = 34;
// Room above a group for its name and note.
export const LABEL_SPACE = 110;

export const INTRO = { width: 460, height: 300 };

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rand, lo, hi) => lo + (hi - lo) * rand();

/** The drawn size of a piece: portrait narrower, wide banners wider. */
function sizeOf(item, kind) {
  const aspect = item.width / item.height;
  let w = BASE[kind];
  if (aspect > 2) w *= 1.65;
  else if (aspect > 1.15) w *= 1.2;
  else if (aspect < 0.9) w *= 0.88;
  w *= item.scale ?? 1;
  return { w: Math.round(w), h: Math.round(w / aspect) };
}

/** The space a piece takes on the desk, with its frame and caption. */
function footprint(kind, w, h) {
  if (kind === "polaroid") return { fw: w + 24, fh: h + 64 };
  if (kind === "paper") return { fw: w + 20, fh: h + 20 + CAPTION };
  if (kind === "sticker") return { fw: w, fh: h }; // stickers go uncaptioned
  return { fw: w, fh: h + CAPTION };
}

/**
 * Lay one group out as a loose pile, with its top-left at (0, 0). Pieces go
 * down in the order they're listed, the first in the middle; each later one
 * spirals out from a random direction until it finds a spot, where it may
 * overlap its neighbours a little (stickers more) or sit a little apart.
 * So a piece added to the end of a group lands around the outside and the
 * rest of the pile stays put.
 */
function layGroup(group) {
  const kind = group.kind;
  const sized = group.items.map((item) => {
    const rand = random(hash(item.src));
    const size = sizeOf(item, kind);
    return { item, rand, ...size, ...footprint(kind, size.w, size.h) };
  });

  const placed = [];
  for (const s of sized) {
    // Positive: how far it may overlap others; negative: space to keep.
    const slack = between(s.rand, -GAP, OVERLAP[kind]);
    const start = s.rand() * Math.PI * 2;
    let spot = null;
    for (let step = 0; step < 4000 && !spot; step++) {
      const theta = start + step * 0.3;
      const r = step * 2.2;
      const cx = Math.cos(theta) * r * 1.3;
      const cy = Math.sin(theta) * r;
      const rect = { x: cx - s.fw / 2, y: cy - s.fh / 2, w: s.fw, h: s.fh };
      if (placed.every((p) => !collides(rect, p.rect, slack))) spot = rect;
    }
    placed.push({ ...s, rect: spot });
  }

  const minX = Math.min(...placed.map((p) => p.rect.x));
  const minY = Math.min(...placed.map((p) => p.rect.y));
  const maxX = Math.max(...placed.map((p) => p.rect.x + p.rect.w));
  const maxY = Math.max(...placed.map((p) => p.rect.y + p.rect.h));

  return {
    ...group,
    width: maxX - minX,
    height: maxY - minY,
    pieces: placed.map((p) => ({
      ...p.item,
      kind,
      x: p.rect.x - minX,
      y: p.rect.y - minY,
      w: p.w,
      h: p.h,
      rotate: between(p.rand, -TILT[kind], TILT[kind]),
    })),
  };
}

function collides(a, b, slack) {
  const s = slack / 2;
  return (
    a.x + s < b.x + b.w - s &&
    a.x + a.w - s > b.x + s &&
    a.y + s < b.y + b.h - s &&
    a.y + a.h - s > b.y + s
  );
}

/**
 * Place the groups around the intro: the first to its left, then right,
 * below and above. A fifth goes left again, beyond the first, and so on, so
 * every side grows outward and groups never land on each other.
 */
export function scatter(groups) {
  const laid = groups.filter((g) => g.items.length).map(layGroup);
  const SPACE = 150; // between the intro and a side group, or two of them
  // How far out each side is filled so far.
  const edge = {
    left: -INTRO.width / 2,
    right: INTRO.width / 2,
    below: INTRO.height / 2,
    above: -INTRO.height / 2,
  };
  const out = [];
  laid.forEach((g, i) => {
    let x;
    let y;
    const side = i % 4;
    if (side === 0) {
      x = edge.left - SPACE - g.width;
      y = -g.height * 0.35;
      edge.left = x;
    } else if (side === 1) {
      x = edge.right + SPACE;
      y = -g.height * 0.45;
      edge.right = x + g.width;
    } else if (side === 2) {
      x = -g.width / 2 + 60;
      y = edge.below + LABEL_SPACE + 60;
      edge.below = y + g.height;
    } else {
      x = -g.width / 2 - 40;
      y = edge.above - 90 - g.height;
      edge.above = y - LABEL_SPACE;
    }
    out.push({
      ...g,
      x,
      y,
      pieces: g.pieces.map((p) => ({ ...p, x: p.x + x, y: p.y + y })),
    });
  });

  // Keep a group that sits above or below clear of the side groups.
  const sides = out.filter((_, i) => i % 4 < 2);
  out.forEach((g, i) => {
    const side = i % 4;
    if (side < 2) return;
    for (const s of sides) {
      const overlapX = g.x < s.x + s.width && g.x + g.width > s.x;
      if (!overlapX) continue;
      if (side === 2 && g.y - LABEL_SPACE < s.y + s.height + 60) {
        shift(g, 0, s.y + s.height + 60 + LABEL_SPACE - g.y);
      }
      if (side === 3 && g.y + g.height > s.y - LABEL_SPACE - 40) {
        shift(g, 0, s.y - LABEL_SPACE - 40 - (g.y + g.height));
      }
    }
  });

  const xs = [-INTRO.width / 2, INTRO.width / 2];
  const ys = [-INTRO.height / 2, INTRO.height / 2];
  out.forEach((g) => {
    xs.push(g.x, g.x + g.width);
    ys.push(g.y - LABEL_SPACE, g.y + g.height);
  });
  const bounds = {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
  return { groups: out, bounds };
}

/**
 * The other way to lay the work out: every piece shuffled in together and
 * spread loosely around the intro with room between them, as the page was
 * before it had groups. The shuffle is seeded by each image's path, so it's
 * the same on every visit, and each piece keeps the tilt it has in its pile.
 *
 * Returns the same shape as `scatter`, each group now spread across the
 * whole desk, with `mixed: true` so the canvas leaves out the group names.
 */
export function mix(groups) {
  const all = groups.flatMap((group) =>
    group.items.map((item) => {
      const kind = group.kind;
      const rand = random(hash(item.src));
      // Drawn in the same order as in a pile, so the tilt comes out the same.
      rand(); // a pile's slack
      const start = rand() * Math.PI * 2;
      const rotate = between(rand, -TILT[kind], TILT[kind]);
      const size = sizeOf(item, kind);
      // Its own stream for the spacing and the shuffle.
      const mixRand = random(hash(`mix:${item.src}`));
      return {
        item,
        group: group.id,
        kind,
        start,
        rotate,
        order: mixRand(),
        gap: between(mixRand, 36, 90),
        ...size,
        ...footprint(kind, size.w, size.h),
      };
    }),
  );
  all.sort((a, b) => a.order - b.order);

  // The intro sits in the middle with a little room around it.
  const ROOM = 50;
  const placed = [
    {
      rect: {
        x: -INTRO.width / 2 - ROOM,
        y: -INTRO.height / 2 - ROOM,
        w: INTRO.width + ROOM * 2,
        h: INTRO.height + ROOM * 2,
      },
    },
  ];
  for (const s of all) {
    let spot = null;
    for (let step = 0; step < 6000 && !spot; step++) {
      const theta = s.start + step * 0.3;
      const r = step * 2.6;
      const cx = Math.cos(theta) * r * 1.5;
      const cy = Math.sin(theta) * r;
      const rect = { x: cx - s.fw / 2, y: cy - s.fh / 2, w: s.fw, h: s.fh };
      if (placed.every((p) => !collides(rect, p.rect, -s.gap))) spot = rect;
    }
    placed.push({ ...s, rect: spot });
  }
  const pieces = placed.slice(1);

  const out = groups
    .filter((g) => g.items.length)
    .map((g) => {
      const own = pieces.filter((p) => p.group === g.id);
      const x = Math.min(...own.map((p) => p.rect.x));
      const y = Math.min(...own.map((p) => p.rect.y));
      return {
        ...g,
        mixed: true,
        x,
        y,
        width: Math.max(...own.map((p) => p.rect.x + p.rect.w)) - x,
        height: Math.max(...own.map((p) => p.rect.y + p.rect.h)) - y,
        pieces: own.map((p) => ({
          ...p.item,
          kind: p.kind,
          x: p.rect.x,
          y: p.rect.y,
          w: p.w,
          h: p.h,
          rotate: p.rotate,
        })),
      };
    });

  const xs = [-INTRO.width / 2, INTRO.width / 2];
  const ys = [-INTRO.height / 2, INTRO.height / 2];
  pieces.forEach(({ rect }) => {
    xs.push(rect.x, rect.x + rect.w);
    ys.push(rect.y, rect.y + rect.h);
  });
  const bounds = {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
  return { groups: out, bounds };
}

function shift(g, dx, dy) {
  g.x += dx;
  g.y += dy;
  g.pieces.forEach((p) => {
    p.x += dx;
    p.y += dy;
  });
}
