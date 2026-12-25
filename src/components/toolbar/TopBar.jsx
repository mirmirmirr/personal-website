import { useLocation } from "react-router-dom";
import { cn } from "../../lib/classnames";
import { Divider, ICON, Panel, Tip, tool, toolHover } from "./shared";
import { LINKS } from "./links";
import SayHi from "./SayHi";

/**
 * The top-right toolbar: outside profiles, then a "say hi!" comment pin
 * that opens a note with Miranda's email.
 *
 * Wider screens only; on phones the links move into the bottom toolbar.
 */
export default function TopBar() {
  const { pathname } = useLocation();
  // Below the top ruler where there is one; the canvas page has none.
  const belowRuler = !pathname.startsWith("/portfolio");

  return (
    <nav
      aria-label="Elsewhere"
      className={cn(
        "fixed right-4 z-50 hidden md:block",
        belowRuler ? "top-9" : "top-4",
      )}
    >
      <Panel>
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
