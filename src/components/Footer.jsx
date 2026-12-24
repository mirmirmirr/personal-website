import useTheme from "./useTheme";
import { Link } from "react-router-dom";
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

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-full outline-none group-hover:bg-blue-100 focus-visible:ring-2 focus-visible:ring-blue dark:group-hover:bg-blue";

export default function Footer() {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <nav
      aria-label="Site"
      className="fixed bottom-[50px] left-1/2 z-50 -translate-x-1/2 transform"
    >
      <div className="flex items-center gap-2 rounded-[25px] border-2 border-gray-200 bg-white p-2 shadow-md shadow-blue-200 transition-transform duration-300 ease-in-out hover:scale-110 dark:border-gray-600 dark:bg-black dark:shadow-blue">
        <LinkGroup
          icon={<HomeIcon className="h-5 w-5" />}
          label="Home"
          link="/"
        />
        <LinkGroup
          icon={<CrumpledPaperIcon className="h-5 w-5" />}
          label="Creative Work"
          link="/portfolio"
        />
        <LinkGroup
          icon={<FaceIcon className="h-5 w-5" />}
          label="About"
          link="/about"
        />
        <div className="flex gap-2 border-x-2 border-gray-200 px-2 dark:border-gray-600">
          <LinkGroup
            icon={<GitHubLogoIcon className="h-5 w-5" />}
            label="GitHub"
            link="https://github.com/mirmirmirr"
            isExternal={true}
          />
          <LinkGroup
            icon={<LinkedInLogoIcon className="h-5 w-5" />}
            label="LinkedIn"
            link="https://www.linkedin.com/in/miranda-zheng-6b0895252/"
            isExternal={true}
          />
          <LinkGroup
            icon={<EnvelopeClosedIcon className="h-5 w-5" />}
            label="Email"
            link="mailto:miranda.mzheng@gmail.com"
          />
        </div>

        <div className="group relative">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isDarkMode ? "Switch to light mode" : "Switch to dark mode"
            }
            className={`${iconButton} cursor-pointer`}
          >
            {isDarkMode ? (
              <SunIcon className="h-5 w-5" />
            ) : (
              <MoonIcon className="h-5 w-5" />
            )}
          </button>
          <Tooltip>{isDarkMode ? "Light mode" : "Dark mode"}</Tooltip>
        </div>
      </div>
    </nav>
  );
}

function Tooltip({ children }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-10 left-1/2 z-20 inline-block origin-bottom -translate-x-1/2 scale-0 rounded-lg border border-blue-100 bg-white px-3 py-[2px] text-[12px] whitespace-nowrap text-blue shadow-md transition-all duration-300 ease-in-out group-focus-within:scale-100 group-hover:scale-100 dark:border-gray-600 dark:bg-black dark:text-white"
    >
      {children}
    </span>
  );
}

function LinkGroup({ icon, label, link, isExternal = false }) {
  return (
    <div className="group relative">
      {isExternal ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          className={iconButton}
        >
          {icon}
        </a>
      ) : link.startsWith("mailto:") ? (
        <a href={link} aria-label={label} className={iconButton}>
          {icon}
        </a>
      ) : (
        <Link to={link} aria-label={label} className={iconButton}>
          {icon}
        </Link>
      )}
      <Tooltip>{label}</Tooltip>
    </div>
  );
}
