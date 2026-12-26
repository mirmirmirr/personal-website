import { useEffect, useRef } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Cross2Icon,
} from "@radix-ui/react-icons";
import { useImage } from "./useImage";

/**
 * A piece shown large over the canvas, with its title and note. Arrow keys
 * or the side buttons step through the rest; Escape, the close button or a
 * click outside the picture closes it.
 */
export default function Lightbox({ piece, onClose, onStep }) {
  const ref = useRef(null);
  // The small copy shows at once (it's usually loaded already); the full
  // one takes its place when it arrives.
  const image = useImage(piece?.src ?? "", Boolean(piece));

  useEffect(() => {
    const dialog = ref.current;
    if (piece && !dialog.open) dialog.showModal();
    if (!piece && dialog.open) dialog.close();
  }, [piece]);

  useEffect(() => {
    if (!piece) return;
    const onKey = (e) => {
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [piece, onStep]);

  return (
    <dialog
      ref={ref}
      aria-label={piece?.title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      {piece && (
        <figure className="flex flex-col items-center gap-4 px-16 py-10">
          <img
            {...image}
            alt={piece.title}
            className="max-h-[78vh] max-w-[min(1100px,80vw)] rounded-[3px] object-contain shadow-2xl"
          />
          <figcaption className="max-w-[60ch] text-center text-white">
            <span className="block font-semibold">{piece.title}</span>
            {piece.note && (
              <span className="mt-1 block font-hand text-[19px] text-white/85">
                {piece.note}
              </span>
            )}
          </figcaption>
        </figure>
      )}

      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="fixed top-5 right-5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-lavender"
      >
        <Cross2Icon className="h-5 w-5" />
      </button>
      {[
        [-1, "Previous piece", ChevronLeftIcon, "left-5"],
        [1, "Next piece", ChevronRightIcon, "right-5"],
      ].map(([dir, label, Icon, side]) => (
        <button
          key={dir}
          type="button"
          onClick={() => onStep(dir)}
          aria-label={label}
          className={`fixed top-1/2 ${side} flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-lavender`}
        >
          <Icon className="h-6 w-6" />
        </button>
      ))}
    </dialog>
  );
}
