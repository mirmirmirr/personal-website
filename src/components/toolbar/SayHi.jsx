import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import { EMAIL } from "./links";

const ADDRESS = EMAIL.replace("mailto:", "");

/**
 * The contact button: Miranda's avatar in a lavender pill. Hover or focus
 * previews a note with her email; a click keeps it open until you click
 * away or press Escape.
 */
export default function SayHi() {
  const [pinned, setPinned] = useState(false);
  const [copied, setCopied] = useState(false);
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

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ADDRESS);
      setCopied(true);
    } catch {
      // No clipboard access: the address is still there to select.
    }
  };

  return (
    <div ref={ref} className="group/hi relative ml-1">
      <button
        type="button"
        aria-expanded={pinned}
        onClick={() => setPinned((p) => !p)}
        className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-lavender py-1 pr-4 pl-1 text-black transition-transform outline-none hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-frame"
      >
        <img
          src="/pictures/avatar.png"
          alt=""
          className="h-7 w-7 rounded-full border-2 border-white object-cover"
        />
        <span className="font-hand text-[17px]">say hi!</span>
      </button>

      {/* The note sits a little below the toolbar; the top padding bridges
          that gap, so it stays open while the pointer moves down onto it. */}
      <div
        className={cn(
          "pointer-events-none absolute top-full right-0 pt-6 opacity-0 transition duration-150 group-focus-within/hi:pointer-events-auto group-focus-within/hi:opacity-100 group-hover/hi:pointer-events-auto group-hover/hi:opacity-100",
          pinned && "pointer-events-auto opacity-100",
        )}
      >
        <div
          role="note"
          className="w-64 rounded-xl bg-white p-3 text-left text-[13px] leading-snug shadow-lg ring-1 ring-black/5 dark:bg-[#2a3033] dark:ring-white/10"
        >
          <span className="mb-0.5 block text-[12px] font-semibold">
            Miranda
          </span>
          <span className="font-hand text-[16px]">
            i&apos;d love to hear from you! send me a note at
          </span>
          <div className="mt-2 flex items-center gap-1 rounded-[8px] bg-black/5 py-1 pr-1 pl-2.5 dark:bg-white/10">
            <a
              href={EMAIL}
              className="min-w-0 flex-1 truncate text-accent hover:underline"
            >
              {ADDRESS}
            </a>
            <button
              type="button"
              onClick={copy}
              aria-label={copied ? "Copied" : "Copy email address"}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[6px] outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-accent dark:hover:bg-white/10"
            >
              {copied ? (
                <CheckIcon aria-hidden="true" className="h-4 w-4" />
              ) : (
                <CopyIcon aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
