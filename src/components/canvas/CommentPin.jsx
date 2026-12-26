import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/classnames";

/**
 * A Figma comment pin: an avatar in a speech-bubble shape. Hover or focus
 * previews the note; a click or tap keeps it open until you click away or
 * press Escape.
 */
export default function CommentPin({ text, className }) {
  const [pinned, setPinned] = useState(false);
  // Hovered or focused: the note shows. The card reads this (data-note-open)
  // to rise above the connectors and its neighbours while it does.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!pinned) return;
    const close = (e) => {
      if (!ref.current?.contains(e.target)) setPinned(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setPinned(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pinned]);

  return (
    <div
      ref={ref}
      data-no-drag
      data-note-open={pinned || hovered || focused || undefined}
      className={cn("group/pin absolute z-20", className)}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <button
        type="button"
        aria-label="Note from Miranda"
        aria-expanded={pinned}
        onClick={() => setPinned((p) => !p)}
        className="block h-7 w-7 cursor-pointer overflow-hidden rounded-[14px_14px_14px_3px] border-2 border-white bg-white shadow-md transition-transform outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-accent dark:border-[#2a3033] dark:bg-[#2a3033]"
      >
        <img
          src="/pictures/avatar.png"
          alt=""
          className="h-full w-full rounded-full object-cover"
        />
      </button>
      <div
        role="note"
        className={cn(
          "pointer-events-none absolute top-0 right-9 w-56 origin-top-right scale-95 rounded-xl bg-white p-3 text-left text-[13px] leading-snug opacity-0 shadow-lg ring-1 ring-black/5 transition duration-150 group-focus-within/pin:scale-100 group-focus-within/pin:opacity-100 group-hover/pin:pointer-events-auto group-hover/pin:scale-100 group-hover/pin:opacity-100 dark:bg-[#2a3033] dark:ring-white/10",
          pinned && "pointer-events-auto scale-100 opacity-100",
        )}
      >
        <span className="mb-0.5 block text-[12px] font-semibold">Miranda</span>
        <span className="font-hand text-[16px] leading-snug">{text}</span>
      </div>
    </div>
  );
}
