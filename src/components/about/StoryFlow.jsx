import { PlayIcon, PlusIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import useSelectable from "../canvas/useSelectable";

/**
 * Miranda's story as a Figma prototype flow: a starting point, a frame per
 * step and a noodle between each, ending on an empty frame for what's
 * next. Runs left to right on wide screens and top to bottom on phones.
 * Each step can be clicked to select it, like a layer.
 */
export default function StoryFlow({ steps }) {
  return (
    <ol className="flex flex-col items-stretch lg:flex-row lg:items-stretch">
      {steps.map((step, i) => (
        <li
          key={step.name}
          className="flex flex-col lg:min-w-0 lg:flex-1 lg:flex-row"
        >
          <Step step={step} first={i === 0} />
          <Noodle />
        </li>
      ))}
      <li className="lg:flex lg:w-36 lg:shrink-0 lg:flex-col">
        <div className="mb-1.5 h-5 text-[12px] text-muted">next</div>
        <div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-accent/60 p-4 text-center text-accent lg:flex-1">
          <PlusIcon aria-hidden="true" className="h-5 w-5" />
          <span className="font-hand text-lg leading-tight">
            always learning
          </span>
        </div>
      </li>
    </ol>
  );
}

const HANDLES = [
  "-top-[5px] -left-[5px]",
  "-top-[5px] -right-[5px]",
  "-bottom-[5px] -left-[5px]",
  "-right-[5px] -bottom-[5px]",
];

// One step. Hover draws Figma's square outline over its bounds; clicking
// selects it, with handles on the corners. Nothing moves or resizes.
function Step({ step, first }) {
  const { ref, selected } = useSelectable();

  return (
    <div className="group/step lg:flex lg:min-w-0 lg:flex-1 lg:flex-col">
      <div
        className={cn(
          "mb-1.5 flex h-5 items-center gap-2 text-[12px] transition-colors",
          selected ? "text-accent" : "text-muted group-hover/step:text-accent",
        )}
      >
        {first && (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-px text-[11px] font-medium text-on-accent">
            <PlayIcon aria-hidden="true" className="h-3 w-3" />
            Flow 1
          </span>
        )}
        <span className="truncate">{step.name}</span>
      </div>
      <div
        ref={ref}
        className="relative cursor-default rounded-lg border border-line bg-card p-4 lg:flex-1"
      >
        <h3 className="font-semibold">{step.title}</h3>
        <p className="mt-1.5 text-[14px] leading-relaxed">{step.text}</p>

        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-px border-2 border-accent",
            selected ? "opacity-100" : "opacity-0 group-hover/step:opacity-100",
          )}
        />
        {selected &&
          HANDLES.map((spot) => (
            <span
              key={spot}
              aria-hidden="true"
              className={`pointer-events-none absolute h-2.5 w-2.5 border-[1.5px] border-accent bg-white ${spot}`}
            />
          ))}
      </div>
    </div>
  );
}

// A connector from one frame to the next: a dot where it leaves, a line,
// and an arrowhead where it lands.
function Noodle() {
  return (
    <div
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center py-1 lg:w-10 lg:py-0 lg:pt-6"
    >
      <svg
        viewBox="0 0 40 16"
        className="h-8 w-10 rotate-90 overflow-visible lg:h-4 lg:w-10 lg:rotate-0"
      >
        <circle
          cx="3"
          cy="8"
          r="3"
          fill="var(--accent)"
          stroke="var(--frame)"
          strokeWidth="1.5"
        />
        <line
          x1="5"
          y1="8"
          x2="34"
          y2="8"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <path d="M 32 3 L 40 8 L 32 13 z" fill="var(--accent)" />
      </svg>
    </div>
  );
}
