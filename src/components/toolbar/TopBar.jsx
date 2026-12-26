import { useLocation } from "react-router-dom";
import { RulerSquareIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";
import { rulers, useRulers } from "../rulersSetting";
import { Divider, ICON, Panel, Tip, tool, toolHover } from "./shared";
import { LINKS } from "./links";
import SayHi from "./SayHi";
import ZoomControl from "./ZoomControl";

/**
 * The top-right toolbar: a zoom control (the creative canvas's, or the
 * overview zoom on the scrolling pages) and a rulers toggle,
 * then outside profiles and a "say hi!" button that opens a note with
 * Miranda's email.
 *
 * Wider screens only; on phones the links move into the bottom toolbar.
 */
export default function TopBar() {
  const { pathname } = useLocation();
  const onCanvas = pathname.startsWith("/portfolio");
  const showRulers = useRulers();

  return (
    <nav
      aria-label="Elsewhere"
      className={cn(
        "fixed right-4 z-50 hidden md:block",
        showRulers ? "top-9" : "top-4",
      )}
    >
      <Panel>
        <ZoomControl target={onCanvas ? "canvas" : "page"} />
        <Tip label="Rulers  ⇧R" side="bottom">
          <button
            type="button"
            aria-label="Show rulers"
            aria-pressed={showRulers}
            onClick={rulers.toggle}
            className={cn(
              tool,
              "cursor-pointer",
              showRulers
                ? "bg-lavender/40 text-foreground dark:bg-accent/25"
                : toolHover,
            )}
          >
            <RulerSquareIcon aria-hidden="true" className={ICON} />
          </button>
        </Tip>
        <Divider />
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Tip key={href} label={label} side="bottom">
            <a
              href={href}
              aria-label={label}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(tool, toolHover)}
            >
              <Icon aria-hidden="true" className={ICON} />
            </a>
          </Tip>
        ))}

        <Divider />
        <SayHi />
      </Panel>
    </nav>
  );
}
