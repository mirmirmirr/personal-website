/**
 * Turns a logo or drawing on a transparent background into a die-cut
 * sticker image: a white border following its outline (with any holes
 * inside filled, as a cutter would), scaled down to a sensible size. The
 * result is a blob URL, made once per image and shared.
 */

const MAX_SIZE = 900; // px, longest side of the artwork before its border
const BORDER = 0.035; // border width, as a share of the artwork's longest side

const cache = new Map();

export function stickerize(src) {
  if (!cache.has(src)) cache.set(src, make(src));
  return cache.get(src);
}

async function make(src) {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  await image.decode();

  const fit = Math.min(
    1,
    MAX_SIZE / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const w = Math.round(image.naturalWidth * fit);
  const h = Math.round(image.naturalHeight * fit);
  const r = Math.max(4, Math.round(Math.max(w, h) * BORDER));
  const W = w + r * 2 + 2;
  const H = h + r * 2 + 2;

  // A white silhouette of the artwork.
  const shape = document.createElement("canvas");
  shape.width = W;
  shape.height = H;
  const sc = shape.getContext("2d");
  sc.drawImage(image, r + 1, r + 1, w, h);
  sc.globalCompositeOperation = "source-in";
  sc.fillStyle = "#fff";
  sc.fillRect(0, 0, W, H);

  // Grow it by the border width by stamping it in a ring around itself.
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const oc = out.getContext("2d", { willReadFrequently: true });
  const STEPS = 32;
  for (const radius of [r, r * 0.66, r * 0.33]) {
    for (let i = 0; i < STEPS; i++) {
      const a = (i / STEPS) * Math.PI * 2;
      oc.drawImage(shape, Math.cos(a) * radius, Math.sin(a) * radius);
    }
  }

  fillHoles(oc, W, H);
  oc.drawImage(image, r + 1, r + 1, w, h);

  const blob = await new Promise((resolve) => out.toBlob(resolve, "image/png"));
  // `scale`: how much wider the sticker is than the artwork alone.
  return { url: URL.createObjectURL(blob), scale: W / w, aspect: H / W };
}

// Make everything the outside can't reach solid white, so letters and gaps
// inside the outline become part of the sticker.
function fillHoles(ctx, W, H) {
  const img = ctx.getImageData(0, 0, W, H);
  const px = img.data;
  const outside = new Uint8Array(W * H);
  const stack = [];
  const visit = (i) => {
    if (outside[i] || px[i * 4 + 3] > 40) return;
    outside[i] = 1;
    stack.push(i);
  };
  for (let x = 0; x < W; x++) {
    visit(x);
    visit((H - 1) * W + x);
  }
  for (let y = 0; y < H; y++) {
    visit(y * W);
    visit(y * W + W - 1);
  }
  while (stack.length) {
    const i = stack.pop();
    const x = i % W;
    if (x > 0) visit(i - 1);
    if (x < W - 1) visit(i + 1);
    if (i >= W) visit(i - W);
    if (i < W * (H - 1)) visit(i + W);
  }
  // Leave the soft pixels along the outer edge alone, so it stays smooth.
  const nearOutside = (i) =>
    (i % W > 0 && outside[i - 1]) ||
    (i % W < W - 1 && outside[i + 1]) ||
    (i >= W && outside[i - W]) ||
    (i < W * (H - 1) && outside[i + W]);
  for (let i = 0; i < W * H; i++) {
    if (!outside[i] && px[i * 4 + 3] < 255 && !nearOutside(i)) {
      px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255;
      px[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
