import { useEffect, useState } from "react";
import { ResetIcon } from "@radix-ui/react-icons";
import {
  DEFAULT_ACCENT,
  getAccent,
  parseHex,
  setAccent,
  subscribeAccent,
} from "../../lib/accent";

/**
 * The Fill row of the Design panel, and it works: click the swatch for a
 * colour picker or type a hex code, and the whole site takes that colour
 * as its accent. It's remembered between visits, and the reset button
 * brings back Miranda's periwinkle.
 */
export default function FillField({ defaultLabel }) {
  const [color, setColor] = useState(getAccent);
  const [draft, setDraft] = useState(null); // the hex box while typing

  useEffect(() => subscribeAccent(setColor), []);

  const isDefault = color === DEFAULT_ACCENT;
  const shown = draft ?? color.slice(1).toUpperCase();

  const commit = () => {
    const hex = parseHex(draft ?? "");
    if (hex) setAccent(hex);
    setDraft(null);
  };

  return (
    <div>
      <div className="flex items-center gap-2 rounded-[4px] bg-background px-2 py-1 focus-within:ring-1 focus-within:ring-accent">
        <label className="relative h-4 w-4 shrink-0 cursor-pointer rounded-[3px] ring-1 ring-black/10 dark:ring-white/15">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-[3px]"
            style={{ backgroundColor: color }}
          />
          <input
            type="color"
            value={color}
            onChange={(e) => setAccent(e.target.value)}
            aria-label="Pick the site's accent colour"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        <input
          type="text"
          value={shown}
          onChange={(e) => {
            const text = e.target.value.replace(/^#/, "").slice(0, 6);
            setDraft(text);
            // A full code repaints the site as it's typed.
            if (text.length === 6 && parseHex(text)) setAccent(parseHex(text));
          }}
          onFocus={(e) => e.target.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              setDraft(null);
              e.currentTarget.blur();
            }
          }}
          spellCheck={false}
          autoComplete="off"
          aria-label="Accent colour hex code"
          className="w-[7ch] bg-transparent font-mono text-[12px] tracking-wide uppercase outline-none"
        />

        {isDefault ? (
          <span className="ml-auto text-muted">{defaultLabel}</span>
        ) : (
          <button
            type="button"
            onClick={() => setAccent(null)}
            className="ml-auto flex cursor-pointer items-center gap-1 text-muted transition-colors hover:text-accent"
          >
            <ResetIcon aria-hidden="true" className="h-3 w-3" />
            back to {defaultLabel.replace(/!$/, "")}
          </button>
        )}
      </div>
      <p className="mt-1.5 text-[12px] text-muted">
        Pick any colour to repaint the site.
      </p>
    </div>
  );
}
