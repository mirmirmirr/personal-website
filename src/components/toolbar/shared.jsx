import { cn } from "../../lib/classnames";

export const ICON = "h-[18px] w-[18px]";

// A square icon button, as in a design tool's toolbars.
export const tool =
  "flex h-9 w-9 items-center justify-center rounded-[6px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent";

export const toolHover = "hover:bg-black/5 dark:hover:bg-white/10";

// The floating panel every toolbar sits in.
export function Panel({ className, children }) {
  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-[13px] bg-frame p-2 shadow-[0_0_0_0.5px_rgba(0,0,0,0.12),0_4px_16px_rgba(0,0,0,0.12)] dark:shadow-[0_0_0_1px_var(--line),0_4px_16px_rgba(0,0,0,0.5)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Divider() {
  return (
    <span aria-hidden="true" className="mx-1 h-6 w-px bg-line md:mx-1.5" />
  );
}

// A small dark label beside the button after a short hover, or at once on
// keyboard focus. `side` says which way it points: above for the bottom
// toolbar, below for the top one.
export function Tip({ label, side = "top", children }) {
  return (
    <div className="group/tip relative">
      {children}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-[4px] bg-neutral-900 px-1.5 py-0.5 text-[11px] leading-4 whitespace-nowrap text-white opacity-0 shadow-md transition-opacity duration-150 group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-[:focus-visible]/tip:opacity-100 group-has-[:focus-visible]/tip:delay-0 dark:bg-neutral-700",
          side === "top" ? "bottom-full mb-2.5" : "top-full mt-2.5",
        )}
      >
        {label}
      </span>
    </div>
  );
}
