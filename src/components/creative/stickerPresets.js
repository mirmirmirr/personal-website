/**
 * How a sticker looks and moves, picked per sticker in creative.json with
 * "preset". These are the presets from the React Bits StickerPeel demo
 * (https://reactbits.dev/components/sticker-peel). Size and tilt are left
 * out: the canvas layout sets those, and "scale" on an item makes it bigger.
 */
const LOOK = {
  finish: "gloss",
  peelDirection: 0,
  peelBackHoverPct: 25,
  peelBackActivePct: 40,
  curlRadius: 12,
  backColor: "#d4d4d8",
  lightingIntensity: 0.5,
  shadowIntensity: 0.6,
  followPointer: true,
  swing: 1,
  friction: 0.5,
  bounce: 0.35,
};

export const PRESETS = {
  // Glossy vinyl. The default.
  signature: LOOK,
  // Gloss, but always peels from the same corner instead of the nearest one.
  classic: { ...LOOK, followPointer: false, peelBackHoverPct: 30 },
  // Rainbow foil that shifts as the light moves.
  holo: { ...LOOK, finish: "holo", lightingIntensity: 0.8 },
  // Flat, no shine, with a pale backing.
  matte: {
    ...LOOK,
    finish: "matte",
    backColor: "#f4f4f5",
    lightingIntensity: 0.3,
    shadowIntensity: 0.45,
  },
  // Thick and stiff: a wide curl, heavy, and slow to swing.
  vinyl: {
    ...LOOK,
    curlRadius: 24,
    peelBackActivePct: 50,
    swing: 0.6,
    friction: 0.75,
    shadowIntensity: 0.75,
  },
  // Thin paper: a tight curl, light and floppy.
  paper: {
    ...LOOK,
    finish: "matte",
    curlRadius: 6,
    backColor: "#fafafa",
    swing: 1.6,
    friction: 0.35,
  },
  // Slides far and bounces off the edges.
  bouncy: { ...LOOK, friction: 0.12, bounce: 0.85, swing: 1.4 },
};

export const DEFAULT_PRESET = "signature";

const warned = new Set();

export function presetFor(piece) {
  const name = piece.preset ?? DEFAULT_PRESET;
  if (!PRESETS[name]) {
    if (import.meta.env.DEV && !warned.has(piece.src)) {
      warned.add(piece.src);
      console.warn(
        `"${piece.title}" has preset "${name}", which isn't one of: ${Object.keys(PRESETS).join(", ")}. Using ${DEFAULT_PRESET}.`,
      );
    }
    return PRESETS[DEFAULT_PRESET];
  }
  return PRESETS[name];
}
