import work from "../resources/creative.json";
import CreativeCanvas from "../components/creative/CreativeCanvas";

/**
 * Creative work: paintings, graphic design, logos and photography spread
 * across a canvas to drag around and zoom into. Add a piece in
 * resources/creative.json (with its image's pixel size) and it finds its
 * own place in its group.
 */
export default function Portfolio() {
  return (
    <CreativeCanvas
      groups={work.groups}
      intro={
        <>
          <p className="font-hand text-[26px] text-accent">drag to explore!</p>
          <h1 className="mt-1 text-[32px] font-bold">Creative Work</h1>
          <p className="mt-2">I love creating art in my free time.</p>
          <p className="mt-6 text-[13px] text-muted pointer-coarse:hidden">
            Drag or scroll to move · pinch or ⌘ scroll to zoom
          </p>
          <p className="mt-6 hidden text-[13px] text-muted pointer-coarse:block">
            Drag to move · pinch to zoom
          </p>
        </>
      }
    />
  );
}
