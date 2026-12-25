// Everything the About page says, kept apart from how it's laid out.

// The intro under the headshot.
export const intro =
  "I love solving programming problems and finding ways to use technology to make life simpler, especially at the intersection of development and design: experiences that look good and are fast and easy to use.";

// The properties panel beside the headshot, like Figma's Design tab.
export const properties = [
  {
    label: "Role",
    rows: [
      ["Title", "Software Engineer"],
      ["Team", "Bloomberg"],
    ],
  },
  {
    label: "Education",
    rows: [
      ["School", "Rensselaer Polytechnic Institute"],
      ["Degree", "B.S. Computer Science + B.S. ITWS"],
      ["Class", "May 2026"],
    ],
  },
];

export const interests = ["development", "design", "performance", "usability"];

// The four polaroids on the Photos board. `x` and `y` are where each one
// starts, as % of the board.
export const photos = [
  {
    src: "/pictures/group.png",
    alt: "Group photo",
    rotate: 6,
    wide: { x: 5, y: 24 },
    narrow: { x: 2, y: 4 },
  },
  {
    src: "/pictures/photographer.JPEG",
    alt: "Miranda with a camera",
    rotate: -6,
    wide: { x: 40, y: 14 },
    narrow: { x: 24, y: 29 },
  },
  {
    src: "/pictures/littleme.png",
    alt: "Young Miranda",
    rotate: 8,
    small: true,
    wide: { x: 29, y: 50 },
    narrow: { x: 4, y: 58 },
  },
  {
    src: "/pictures/family.jpg",
    alt: "Family photo",
    rotate: 12,
    wide: { x: 66, y: 30 },
    narrow: { x: 30, y: 63 },
  },
];

// "How I got here": one card per step, joined like a prototype flow.
export const story = [
  {
    name: "tech-person",
    title: "The family tech person",
    text: "I spent hours troubleshooting phones and computers, and teaching my grandpa easier ways to use his phone.",
  },
  {
    name: "sister",
    title: "A nudge from my sister",
    text: "At the end of high school, my sister inspired me to choose computer science as my major.",
  },
  {
    name: "rpi",
    title: "Rensselaer",
    text: "A dual degree in Computer Science and Information Technology & Web Sciences, finished in May 2026.",
  },
  {
    name: "bloomberg",
    title: "Bloomberg",
    text: "Now I'm a software engineer, and I've been loving it ever since.",
  },
];

export const resume = {
  href: "/MirandaZheng_Resume.pdf",
  file: "MirandaZheng_Resume.pdf",
};
