import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/classnames";
import { smallSrc } from "../../lib/webp";
import StickerPeel from "./StickerPeel";
import { presetFor } from "./stickerPresets";
import { stickerize } from "./stickerize";
import { useZoom, viewport } from "./viewport";

// How far past the work stickers can be tossed, all the way round.
const MARGIN = 1200;
// Each live sticker is its own WebGL context, and browsers only allow about
// sixteen on a page, so past this many the rest stay flat pictures.
const MAX_LIVE = 12;
// Below this zoom the peel is too small to see, so stickers stay flat.
const LIVE_ZOOM = 0.45;

let live = 0;

/**
 * A group of die-cut stickers. Each starts as a flat picture and comes to
 * life (peels on hover, can be picked up and thrown anywhere on the desk,
 * even onto other pieces, and looks and moves like its preset from
 * stickerPresets.js) once it is on
 * screen and the view is close enough to see it. A click without a drag opens it large.
 */
export default function StickerSheet({
  group,
  area,
  delay,
  onOpen,
  onFocusPiece,
}) {
  // The whole desk and well past it, so a sticker can go anywhere.
  const zone = {
    x: area.x - MARGIN,
    y: area.y - MARGIN,
    width: area.width + MARGIN * 2,
    height: area.height + MARGIN * 2,
  };

  return (
    <div
      // Above the other pieces, so a sticker can be stuck onto one.
      className="pointer-events-none absolute z-10"
      style={{
        left: zone.x,
        top: zone.y,
        width: zone.width,
        height: zone.height,
      }}
      // Grabbing a live sticker moves the sticker, not the canvas.
      onPointerDown={(e) => {
        if (e.target.closest("[data-sticker]")) e.stopPropagation();
      }}
    >
      {group.pieces.map((p) => (
        <Sticker
          key={p.src}
          piece={p}
          zone={zone}
          delay={delay(p)}
          onOpen={onOpen}
          onFocus={onFocusPiece(p)}
        />
      ))}
    </div>
  );
}

function Sticker({ piece, zone, delay, onOpen, onFocus }) {
  const [art, setArt] = useState(null);
  const [isLive, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const dragged = useRef(false);

  useEffect(() => {
    let cancelled = false;
    // The small copy is plenty for a sticker; the original if it is missing.
    stickerize(smallSrc(piece.src))
      .catch(() => stickerize(piece.src))
      .then(
        (result) => !cancelled && setArt(result),
        () => {}, // keep the plain picture if the image can't be processed
      );
    return () => {
      cancelled = true;
    };
  }, [piece.src]);

  // Give its place back when it goes, e.g. when the layout is switched.
  useEffect(() => {
    if (!isLive) return undefined;
    return () => {
      live -= 1;
    };
  }, [isLive]);

  // Come to life the first time it's on screen and close enough, and then
  // stay alive so anywhere it's been thrown is kept.
  useEffect(() => {
    if (isLive || !art) return undefined;
    const check = ({ x, y, z }) => {
      if (z < LIVE_ZOOM || live >= MAX_LIVE) return;
      const left = piece.x * z + x;
      const top = piece.y * z + y;
      const pad = 200;
      const onScreen =
        left + piece.w * z > -pad &&
        top + piece.h * z > -pad &&
        left < window.innerWidth + pad &&
        top < window.innerHeight + pad;
      if (onScreen) {
        live += 1;
        setLive(true);
      }
    };
    check(viewport.get());
    return viewport.subscribe(check);
  }, [art, isLive, piece]);

  // The sticker's own position inside its group's area, from the middle.
  const cx = piece.x + piece.w / 2 - zone.x;
  const cy = piece.y + piece.h / 2 - zone.y;
  const width = art ? piece.w * art.scale : piece.w;
  const height = width * (art ? art.aspect : piece.h / piece.w);
  const showPeel = isLive && art;

  return (
    <>
      {/* The flat picture, until the live sticker has drawn itself. */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute",
          ready && "invisible",
          !art &&
            "[filter:drop-shadow(3px_0_0_#fff)_drop-shadow(-3px_0_0_#fff)_drop-shadow(0_3px_0_#fff)_drop-shadow(0_-3px_0_#fff)]",
        )}
        style={{
          left: cx - width / 2,
          top: cy - height / 2,
          transform: `rotate(${piece.rotate}deg)`,
        }}
      >
        <img
          src={art ? art.url : smallSrc(piece.src)}
          alt=""
          draggable={false}
          className="creative-drop-in block max-w-none drop-shadow-[0_3px_5px_rgba(0,0,0,0.22)] select-none"
          style={{ width, animationDelay: `${delay}ms` }}
        />
      </div>

      {showPeel && (
        <LivePeel
          art={art}
          piece={piece}
          width={width}
          offset={{ x: cx - zone.width / 2, y: cy - zone.height / 2 }}
          onReady={() => setReady(true)}
          onDragStart={() => {
            dragged.current = true;
          }}
          onClick={() => {
            if (dragged.current) dragged.current = false;
            else onOpen(piece);
          }}
        />
      )}

      {/* For keyboards and screen readers, and for clicks while it's still
          a flat picture. A live sticker takes the pointer itself. */}
      <button
        type="button"
        onClick={() => onOpen(piece)}
        onFocus={onFocus}
        aria-label={`${piece.title} sticker, open larger`}
        className={cn(
          "absolute cursor-pointer rounded-full outline-none focus-visible:ring-4 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background",
          ready ? "pointer-events-none" : "pointer-events-auto",
        )}
        style={{
          left: cx - width / 2,
          top: cy - height / 2,
          width,
          height,
          transform: `rotate(${piece.rotate}deg)`,
        }}
      />
    </>
  );
}

// Kept separate so only live stickers re-render as the zoom changes, to
// keep their drawing sharp.
function LivePeel({
  art,
  piece,
  width,
  offset,
  onReady,
  onDragStart,
  onClick,
}) {
  const z = useZoom();
  const dpr = Math.min(4, Math.ceil((window.devicePixelRatio || 1) * z));
  return (
    <StickerPeel
      data-sticker
      imageSrc={art.url}
      width={width}
      rotate={piece.rotate}
      {...presetFor(piece)}
      intro={false}
      initialPosition={offset}
      dpr={dpr}
      onReady={onReady}
      onDragStart={onDragStart}
      onClick={onClick}
    />
  );
}
