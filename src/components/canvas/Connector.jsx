import { useId } from "react";
import { cn } from "../../lib/classnames";
import { connectorPath } from "./layout";

// A prototype-style noodle between two cards. Like Figma, it only shows while
// one of its ends is hovered or selected.
export default function Connector({ from, to, label, visible }) {
  const markerId = useId().replace(/:/g, "");
  const { d, start, mid } = connectorPath(from, to);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-50 transition-opacity duration-200",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-blue)" />
          </marker>
        </defs>
        <path
          d={d}
          fill="none"
          stroke="var(--color-blue)"
          strokeWidth="2"
          markerEnd={`url(#${markerId})`}
        />
        <circle
          cx={start[0]}
          cy={start[1]}
          r="4"
          fill="var(--color-blue)"
          stroke="var(--frame)"
          strokeWidth="2"
        />
      </svg>
      {label && (
        <span
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue px-2 py-0.5 text-[11px] font-medium text-white"
          style={{ left: mid[0], top: mid[1] }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
