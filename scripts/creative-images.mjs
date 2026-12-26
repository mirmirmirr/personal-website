// Makes the WebP copies of every image on the creative page: a small one
// for the canvas (name.sm.webp) and a full one for close-ups and the
// lightbox (name.webp), next to the original in public/.
//
//   npm run images
//
// Run it after adding or changing a picture in src/resources/creative.json.
// Copies newer than their original are left alone; --force remakes them all.

import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { FULL_SIZE, SMALL_SIZE, fullSrc, smallSrc } from "../src/lib/webp.js";

const root = path.resolve(import.meta.dirname, "..");
const force = process.argv.includes("--force");

const data = JSON.parse(
  await readFile(path.join(root, "src/resources/creative.json"), "utf8"),
);
const sources = [];
(function collect(node) {
  if (Array.isArray(node)) node.forEach(collect);
  else if (node && typeof node === "object") {
    if (typeof node.src === "string") sources.push(node.src);
    Object.values(node).forEach(collect);
  }
})(data);

const mtime = (file) =>
  stat(file).then(
    (s) => s.mtimeMs,
    () => 0,
  );
const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

let before = 0;
let after = 0;
for (const src of sources) {
  const input = path.join(root, "public", src);
  const original = await mtime(input);
  if (!original) {
    console.warn(`missing: ${src}`);
    continue;
  }
  before += (await stat(input)).size;

  for (const [out, size] of [
    [smallSrc(src), SMALL_SIZE],
    [fullSrc(src), FULL_SIZE],
  ]) {
    const output = path.join(root, "public", out);
    if (force || (await mtime(output)) < original) {
      await sharp(input)
        .rotate() // follow the camera's orientation flag
        .resize(size, size, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80, alphaQuality: 90, effort: 6 })
        .toFile(output);
      console.log(`wrote ${out}`);
    }
    if (size === SMALL_SIZE) after += (await stat(output)).size;
  }
}

console.log(
  `${sources.length} images: originals ${kb(before)}, canvas copies ${kb(after)}`,
);
