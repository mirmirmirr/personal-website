import { cn } from "../../lib/classnames";
import { Panel } from "../toolbar/shared";
import { useRulers } from "../rulersSetting";

const OPTIONS = [
  { value: "mixed", label: "mixed" },
  { value: "organized", label: "organized" },
];

/**
 * A two-way switch in the canvas's top-left corner, on a sunken track like
 * the light/dark switch: lay the work out mixed together or organized into
 * its groups.
 */
export default function LayoutSwitch({ value, onChange }) {
  // Clear of the rulers when they're showing (wider screens only).
  const showRulers = useRulers();
  return (
    <div
      className={cn(
        "fixed top-4 left-4 z-40",
        showRulers && "md:top-9 md:left-9",
      )}
      // Not a drag on the canvas.
      onPointerDown={(e) => e.stopPropagation()}
    >
      <Panel className="p-1.5">
        <div
          role="radiogroup"
          aria-label="Layout"
          className="flex items-center gap-0.5 rounded-[8px] bg-black/5 p-0.5 dark:bg-white/10"
        >
          {OPTIONS.map(({ value: v, label }) => {
            const on = value === v;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => !on && onChange(v)}
                className={cn(
                  "flex h-8 cursor-pointer items-center rounded-[6px] px-2.5 font-hand text-[15px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent md:text-[17px]",
                  on
                    ? "bg-frame text-accent shadow-[0_0_0_0.5px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.1)] dark:bg-white/15 dark:text-white dark:shadow-none"
                    : "text-muted hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
