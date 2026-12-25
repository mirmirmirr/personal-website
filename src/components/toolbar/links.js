import {
  LinkedInLogoIcon,
  GitHubLogoIcon,
  EnvelopeClosedIcon,
} from "@radix-ui/react-icons";

export const EMAIL = "mailto:miranda.mzheng@gmail.com";

// Outside profiles, shown in the top-right toolbar (or the bottom one on
// phones).
export const LINKS = [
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
];

export const EMAIL_LINK = {
  href: EMAIL,
  label: "Email",
  icon: EnvelopeClosedIcon,
};
