import { useRef, useState } from "react";
import { motion } from "motion/react";
import { LayoutIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import useElementWidth from "../canvas/useElementWidth";

// Narrower than this, the photos use their phone spots.
const NARROW = 640;

/**
 * Polaroids scattered on a board: drag them around, and the one you grab
 * comes to the top. Spots are % of the board, so they still spread out
 * when the board is resized, and "Tidy up" puts them all back.
 */
export default function Polaroids({ photos }) {
  const ref = useRef(null);
  const width = useElementWidth(ref);
  const narrow = width > 0 && width < NARROW;
  const [order, setOrder] = useState(() => photos.map((p) => p.src));
  const [moved, setMoved] = useState(false);
  // Changing this remounts the photos, which drops where they were dragged.
  const [round, setRound] = useState(0);

  const toFront = (src) =>
    setOrder((o) => [...o.filter((s) => s !== src), src]);

  const tidy = () => {
    setRound((r) => r + 1);
    setOrder(photos.map((p) => p.src));
    setMoved(false);
  };

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      {photos.map((photo) => {
        const spot = narrow ? photo.narrow : photo.wide;
        return (
          <motion.figure
            key={`${photo.src}-${round}`}
            drag
            dragConstraints={ref}
            dragElastic={0.4}
            dragMomentum={false}
            onPointerDown={() => toFront(photo.src)}
            onDragEnd={() => setMoved(true)}
            whileDrag={{ scale: 1.04 }}
            className={cn(
              "absolute m-0 cursor-grab touch-none bg-neutral-100 p-1.5 pb-6 shadow-md ring-1 ring-black/5 active:cursor-grabbing dark:bg-neutral-200",
              photo.small
                ? narrow
                  ? "w-24"
                  : "w-32"
                : narrow
                  ? "w-40"
                  : "w-60 lg:w-72",
            )}
            style={{
              left: `${spot.x}%`,
              top: `${spot.y}%`,
              rotate: photo.rotate,
              zIndex: order.indexOf(photo.src) + 1,
            }}
          >
            <img
              src={photo.src}
              alt={photo.alt}
              loading="lazy"
              draggable={false}
              className="pointer-events-none block w-full"
            />
          </motion.figure>
        );
      })}

      {moved && (
        <button
          type="button"
          onClick={tidy}
          className="frame-control absolute right-3 bottom-3 z-30 flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-frame px-2 py-1 text-[12px] font-medium transition-colors hover:border-accent hover:text-accent"
        >
          <LayoutIcon aria-hidden="true" className="h-3.5 w-3.5" />
          Tidy up photos
        </button>
      )}
    </div>
  );
}
