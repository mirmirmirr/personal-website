import { experienceData, projectData } from "../resources/projects.jsx";
import CanvasBoard from "../components/canvas/CanvasBoard";
import {
  ExperienceContent,
  ProjectContent,
} from "../components/canvas/WorkCards";

// Default card sizes in grid columns (of 6) and px. Bigger cards are the
// projects worth looking at first; "Tidy up" returns to exactly this.
// Two by two, with the current job first.
const EXPERIENCE_SIZES = {
  4: { span: 3, h: 224 }, // Bloomberg
  1: { span: 3, h: 224 }, // Lockheed Martin
  2: { span: 3, h: 224 }, // Johnson & Johnson
  3: { span: 3, h: 224 }, // NASA
};

const PROJECT_SIZES = {
  13: { span: 4, h: 288 }, // Plancake
  14: { span: 2, h: 288 }, // CARPI
  17: { span: 3, h: 256 }, // PowerToys
  16: { span: 3, h: 256 }, // FlyBy
  15: { span: 2, h: 256 }, // Asian Cafe
  11: { span: 2, h: 256 }, // tomeeto
  12: { span: 2, h: 256 }, // AIpaca
};

const PROJECT_LINKS = [{ from: 11, to: 13, label: "v2" }];

export default function Projects() {
  return (
    <div className="flex flex-col gap-14">
      <CanvasBoard
        label="experience & research"
        items={experienceData}
        defaults={EXPERIENCE_SIZES}
        getName={(item) => item.company}
        renderContent={(item, view) => (
          <ExperienceContent item={item} {...view} />
        )}
      />
      <CanvasBoard
        label="projects"
        items={projectData}
        defaults={PROJECT_SIZES}
        connectors={PROJECT_LINKS}
        getName={(item) => item.title}
        renderContent={(item, view) => <ProjectContent item={item} {...view} />}
      />
    </div>
  );
}
