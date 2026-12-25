import { useEffect, useRef, useState } from "react";
import { MinusIcon, PlusIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import { useZoom, viewport } from "../creative/viewport";
import { Tip, tool, toolHover } from "./shared";

const PRESETS = [
  { label: "Zoom to fit", keys: "⇧1", run: () => viewport.fit() },
  { label: "Zoom to 50%", run: () => viewport.zoomTo(0.5) },
  { label: "Zoom to 100%", keys: "0", run: () => viewport.zoomTo(1) },
  { label: "Zoom to 200%", run: () => viewport.zoomTo(2) },
];

/**
 * Zoom out, the current zoom (which opens a menu of presets) and zoom in,
 * for the creative canvas.
 */
export default function ZoomControl() {
  const z = useZoom();
  const [menu, setMenu] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e) => {
      if (!ref.current?.contains(e.target)) setMenu(false);
    };
    const onKey = (e) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <div ref={ref} className="relative flex items-center">
      <Tip label="Zoom out" side="bottom">
        <button
          type="button"
          aria-label="Zoom out"
          onClick={viewport.zoomOut}
          className={cn(tool, "w-8 cursor-pointer", toolHover)}
        >
          <MinusIcon aria-hidden="true" className="h-4 w-4" />
        </button>
      </Tip>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={menu}
        aria-label={`Zoom ${Math.round(z * 100)}%, more zoom options`}
        onClick={() => setMenu((m) => !m)}
        className="h-9 w-14 cursor-pointer rounded-[6px] text-[13px] font-medium tabular-nums outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-accent dark:hover:bg-white/10"
      >
        {Math.round(z * 100)}%
      </button>
      <Tip label="Zoom in" side="bottom">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={viewport.zoomIn}
          className={cn(tool, "w-8 cursor-pointer", toolHover)}
        >
          <PlusIcon aria-hidden="true" className="h-4 w-4" />
        </button>
      </Tip>

      {menu && (
        <div
          role="menu"
          className="absolute top-full left-1/2 mt-3 w-48 -translate-x-1/2 rounded-xl bg-frame p-1.5 text-[13px] shadow-lg ring-1 ring-black/5 dark:ring-white/10"
        >
          {PRESETS.map(({ label, keys, run }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={() => {
                run();
                setMenu(false);
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left outline-none hover:bg-black/5 focus-visible:bg-black/5 dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
            >
              {label}
              {keys && <span className="text-muted">{keys}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
