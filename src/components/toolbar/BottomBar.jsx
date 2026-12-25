import { Link, useLocation } from "react-router-dom";
import { SunIcon, MoonIcon } from "@radix-ui/react-icons";
import useTheme from "../useTheme";
import { cn } from "../../lib/classnames";
import { Divider, ICON, Panel, Tip, tool, toolHover } from "./shared";
import { EMAIL_LINK, LINKS } from "./links";

const PAGES = [
  { to: "/", label: "home" },
  { to: "/portfolio", label: "creative" },
  { to: "/about", label: "about" },
];

/**
 * The site nav, a floating toolbar along the bottom: the pages as
 * lowercase words with the current one on lavender, then a light/dark
 * switch on its own sunken section. On phones, where there is no top-right
 * toolbar, the outside links sit between the two.
 */
export default function BottomBar() {
  const { pathname } = useLocation();
  const { isDarkMode, toggleTheme } = useTheme();
  const isCurrent = (to) =>
    to === "/" ? pathname === "/" : pathname.startsWith(to);

  return (
    <nav
      aria-label="Site"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2"
    >
      <Panel className="gap-0.5 p-1.5 md:gap-1 md:p-2">
        {PAGES.map(({ to, label }) => {
          const current = isCurrent(to);
          return (
            <Link
              key={to}
              to={to}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex h-9 items-center rounded-[8px] px-2 font-hand text-[15px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent md:px-3 md:text-[17px]",
                current ? "bg-lavender text-black" : toolHover,
              )}
            >
              {label}
            </Link>
          );
        })}

        <div className="flex items-center gap-0.5 md:hidden">
          <Divider />
          {[...LINKS, EMAIL_LINK].map(({ href, label, icon: Icon }) => {
            const external = href.startsWith("http");
            return (
              <Tip key={href} label={label}>
                <a
                  href={href}
                  aria-label={label}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  className={cn(tool, "w-8", toolHover)}
                >
                  <Icon aria-hidden="true" className={ICON} />
                </a>
              </Tip>
            );
          })}
        </div>

        <Divider />

        {/* On phones, one button that flips the theme, to save room. */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            isDarkMode ? "Switch to light mode" : "Switch to dark mode"
          }
          className={cn(tool, "w-8 md:hidden", toolHover)}
        >
          {isDarkMode ? (
            <SunIcon aria-hidden="true" className={ICON} />
          ) : (
            <MoonIcon aria-hidden="true" className={ICON} />
          )}
        </button>

        {/* A two-way switch on a sunken track, the current mode raised. */}
        <div
          role="radiogroup"
          aria-label="Theme"
          className="hidden items-center gap-0.5 rounded-[8px] bg-black/5 p-0.5 md:flex dark:bg-white/10"
        >
          {[
            { dark: false, label: "Light mode", icon: SunIcon },
            { dark: true, label: "Dark mode", icon: MoonIcon },
          ].map(({ dark, label, icon: Icon }) => {
            const on = isDarkMode === dark;
            return (
              <Tip key={label} label={label}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={label}
                  onClick={() => !on && toggleTheme()}
                  className={cn(
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    on
                      ? "bg-frame text-accent shadow-[0_0_0_0.5px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.1)] dark:bg-white/15 dark:text-white dark:shadow-none"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </button>
              </Tip>
            );
          })}
        </div>
      </Panel>
    </nav>
  );
}
