import { Link, useLocation } from "react-router-dom";
import {
  HomeIcon,
  EnvelopeClosedIcon,
  SunIcon,
  MoonIcon,
  CrumpledPaperIcon,
  FaceIcon,
  LinkedInLogoIcon,
  GitHubLogoIcon,
} from "@radix-ui/react-icons";
import useTheme from "./useTheme";
import { cn } from "../lib/classnames";

const PAGES = [
  { to: "/", label: "Home", icon: HomeIcon },
  { to: "/portfolio", label: "Creative Work", icon: CrumpledPaperIcon },
  { to: "/about", label: "About", icon: FaceIcon },
];

const LINKS = [
  {
    href: "https://github.com/mirmirmirr",
    label: "GitHub",
    icon: GitHubLogoIcon,
  },
  {
    href: "https://www.linkedin.com/in/miranda-zheng-6b0895252/",
    label: "LinkedIn",
    icon: LinkedInLogoIcon,
  },
  {
    href: "mailto:miranda.mzheng@gmail.com",
    label: "Email",
    icon: EnvelopeClosedIcon,
  },
];

const ICON = "h-[18px] w-[18px]";

const tool =
  "flex h-9 w-9 items-center justify-center rounded-[6px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue";

/**
 * The site nav, styled like a design tool's bottom toolbar: pages are the
 * tools, with the current one filled in, then outside links, then a
 * light/dark switch.
 */
export default function Footer() {
  const { pathname } = useLocation();
  const { isDarkMode, toggleTheme } = useTheme();
  const isCurrent = (to) =>
    to === "/" ? pathname === "/" : pathname.startsWith(to);

  return (
    <nav
      aria-label="Site"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2"
    >
      <div className="flex items-center gap-1 rounded-[13px] bg-frame p-2 shadow-[0_0_0_0.5px_rgba(0,0,0,0.12),0_4px_16px_rgba(0,0,0,0.12)] dark:shadow-[0_0_0_1px_var(--line),0_4px_16px_rgba(0,0,0,0.5)]">
        {PAGES.map(({ to, label, icon: Icon }) => {
          const current = isCurrent(to);
          return (
            <Tip key={to} label={label}>
              <Link
                to={to}
                aria-label={label}
                aria-current={current ? "page" : undefined}
                className={cn(
                  tool,
                  current
                    ? "bg-blue text-white"
                    : "hover:bg-black/5 dark:hover:bg-white/10",
                )}
              >
                <Icon aria-hidden="true" className={ICON} />
              </Link>
            </Tip>
          );
        })}

        <Divider />

        {LINKS.map(({ href, label, icon: Icon }) => {
          const external = href.startsWith("http");
          return (
            <Tip key={href} label={label}>
              <a
                href={href}
                aria-label={label}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                className={cn(tool, "hover:bg-black/5 dark:hover:bg-white/10")}
              >
                <Icon aria-hidden="true" className={ICON} />
              </a>
            </Tip>
          );
        })}

        <Divider />

        {/* A two-way switch on a sunken track, the current mode raised. */}
        <div
          role="radiogroup"
          aria-label="Theme"
          className="flex items-center gap-0.5 rounded-[8px] bg-black/5 p-0.5 dark:bg-white/10"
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
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue",
                    on
                      ? "bg-frame text-blue shadow-[0_0_0_0.5px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.1)] dark:bg-white/15 dark:text-white dark:shadow-none"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </button>
              </Tip>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1.5 h-6 w-px bg-line" />;
}

// A small dark label above the button after a short hover, or at once on
// keyboard focus.
function Tip({ label, children }) {
  return (
    <div className="group/tip relative">
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 rounded-[4px] bg-neutral-900 px-1.5 py-0.5 text-[11px] leading-4 whitespace-nowrap text-white opacity-0 shadow-md transition-opacity duration-150 group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-[:focus-visible]/tip:opacity-100 group-has-[:focus-visible]/tip:delay-0 dark:bg-neutral-700"
      >
        {label}
      </span>
    </div>
  );
}
