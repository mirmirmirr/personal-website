import { useId } from "react";
import { FrameIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import { FRAME_PADDING } from "./layout";

/**
 * A Figma-style frame: a surface with its name sitting just above the
 * top-left corner, and room on the right of that line for frame actions.
 * Frame names are always lowercase, like layer names.
 */
export default function Frame({ label, actions, className, children }) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      data-frame
      className={cn("group/frame", className)}
    >
      <div className="mb-2 flex min-h-7 items-end justify-between gap-4">
        <h2
          id={id}
          className="flex items-center gap-1.5 text-[13px] font-medium text-muted lowercase transition-colors group-hover/frame:text-accent"
        >
          <FrameIcon aria-hidden="true" className="h-3.5 w-3.5" />
          {label}
        </h2>
        {actions}
      </div>
      <div
        className="bg-frame shadow-[0_0_0_1px_var(--line)]"
        style={{ padding: FRAME_PADDING }}
      >
        {children}
      </div>
    </section>
  );
}
