import { useEffect, useState } from "react";
import ResizableBox from "../components/ResizeableBox";
import Frame from "../components/canvas/Frame";
import Inspector from "../components/about/Inspector";
import Polaroids from "../components/about/Polaroids";
import StoryFlow from "../components/about/StoryFlow";
import {
  interests,
  intro,
  photos,
  properties,
  resume,
  story,
} from "../resources/about";

/**
 * About Miranda, laid out like a design file: her headshot selected with
 * its properties beside it, a board of photos to push around and her story
 * as a prototype flow. The words live in resources/about.js.
 */
export default function About() {
  const isSmallScreen = useIsSmallScreen();

  return (
    <div className="mt-4 flex flex-col gap-16 md:mt-16 md:gap-24">
      <Inspector
        intro={intro}
        properties={properties}
        interests={interests}
        resume={resume}
      />

      {/* The resizable frame is positioned, so it needs a box in the flow. */}
      <div>
        <ResizableBox
          width="100%"
          height={isSmallScreen ? 560 : 400}
          dragging={false}
          resizable={!isSmallScreen}
          label="photos"
          selectable
          className="bg-frame shadow-[0_0_0_1px_var(--line)]"
        >
          <Polaroids photos={photos} />
        </ResizableBox>
      </div>

      <Frame label="how i got here">
        <div className="p-2 md:p-4">
          <StoryFlow steps={story} />
        </div>
      </Frame>
    </div>
  );
}

function useIsSmallScreen() {
  const query = "(max-width: 639px)";
  const [small, setSmall] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = () => setSmall(list.matches);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, []);

  return small;
}
