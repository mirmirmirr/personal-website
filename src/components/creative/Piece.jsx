import { cn } from "../../lib/classnames";
import CommentPin from "../canvas/CommentPin";
import { useCanvasImage } from "./useImage";

/**
 * One piece of work on the canvas, dressed as the kind of thing it is:
 * paintings as paper taped down, designs as prints with taped corners,
 * logos as die-cut stickers and photos as polaroids. A click opens it
 * large; a note, if it has one, is a comment pin on its corner.
 */
export default function Piece({ piece, delay, onOpen, onFocus }) {
  const { kind, x, y, w, h, rotate, title, note } = piece;
  const image = useCanvasImage(piece);

  return (
    <div
      // w-max: the canvas has no width of its own to shrink pieces into.
      className="group/piece absolute w-max"
      style={{
        left: x,
        top: y,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <div
        className="creative-drop-in transition-transform duration-200 ease-out group-hover/piece:-translate-y-1 group-hover/piece:scale-[1.02]"
        style={{ animationDelay: `${delay}ms` }}
      >
        <button
          type="button"
          onClick={() => onOpen(piece)}
          onFocus={onFocus}
          aria-label={`${title}, open larger`}
          className="block cursor-pointer rounded-[2px] outline-none focus-visible:ring-4 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        >
          <Dressing kind={kind} w={w} h={h} caption={title}>
            <img
              {...image}
              alt=""
              width={w}
              height={h}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="block max-w-none select-none"
              style={{ width: w, height: h }}
            />
          </Dressing>
        </button>

        {kind === "polaroid" || kind === "sticker" ? null : (
          <p
            className="mt-2.5 truncate text-[13px] text-muted"
            style={{ maxWidth: w }}
          >
            {title}
          </p>
        )}

        {note && <CommentPin text={note} className="-top-3 -right-3" />}
      </div>
    </div>
  );
}

function Dressing({ kind, w, h, caption, children }) {
  if (kind === "sticker") {
    // A white die-cut edge that follows the logo's own outline.
    return (
      <div className="[filter:drop-shadow(3px_0_0_#fff)_drop-shadow(-3px_0_0_#fff)_drop-shadow(0_3px_0_#fff)_drop-shadow(0_-3px_0_#fff)_drop-shadow(0_4px_6px_rgba(0,0,0,0.22))]">
        {children}
      </div>
    );
  }

  if (kind === "polaroid") {
    return (
      <div className="bg-[#fbfbfd] p-3 pb-0 shadow-[0_1px_2px_rgba(0,0,0,0.12),0_8px_24px_rgba(0,0,0,0.14)]">
        {children}
        <span
          className="flex h-[52px] items-center truncate px-1 text-left text-[13px] text-neutral-600"
          style={{ width: w }}
        >
          {caption}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative shadow-[0_1px_2px_rgba(0,0,0,0.1),0_10px_28px_rgba(0,0,0,0.14)]",
        kind === "paper" && "bg-[#fbfbfd] p-2.5",
      )}
      style={{
        width: kind === "paper" ? w + 20 : w,
        height: kind === "paper" ? h + 20 : h,
      }}
    >
      {children}
      {kind === "paper" ? (
        <Tape className="-top-3 left-1/2 w-[86px] -translate-x-1/2 -rotate-2" />
      ) : (
        <>
          <Tape className="-top-2 -left-5 w-[64px] -rotate-[38deg]" />
          <Tape className="-top-2 -right-5 w-[64px] rotate-[38deg]" />
        </>
      )}
    </div>
  );
}

// A strip of lavender washi tape, slightly see-through.
function Tape({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute h-[24px] bg-lavender/70 shadow-[0_1px_1px_rgba(0,0,0,0.06)] backdrop-blur-[1px]",
        className,
      )}
    />
  );
}
