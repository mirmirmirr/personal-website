import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../../lib/classnames";
import { overview, useOverviewZoom } from "./overview";

// Only where there's a trackpad or wheel to zoom with and room to see it.
const ENABLED = "(min-width: 768px)";
// Room kept clear above and below the page at "Zoom to fit", for the
// toolbars.
const FIT_MARGIN = 160;
// Where a frame's top lands when you click it to zoom back in: just under
// the top toolbar.
const FRAME_TOP = 88;

/**
 * A scrolling page that can zoom out into an overview of its frames, like
 * zooming out on a Figma page: ⌘/Ctrl-scroll or pinch, the zoom control,
 * Shift+1 to fit and 0 for 100%. At 100% it's an ordinary page.
 *
 * Zoomed out, the page is for looking at: frames outline on hover and a
 * click zooms back in with that frame at the top, and nothing inside can
 * be dragged or clicked until then. Anything with `data-frame` counts as a
 * frame.
 *
 * The page is shrunk with a transform, and the box around it is resized to
 * match so the window scrolls the right distance. At 100% there's no
 * transform at all, so fixed-position overlays inside work as usual.
 */
export default function Overview({ className, children }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const naturalH = useRef(0);
  const z = useOverviewZoom();
  const enabled = useMedia(ENABLED);

  useLayoutEffect(() => {
    const inner = innerRef.current;
    const measure = () => {
      naturalH.current = inner.offsetHeight; // ignores the transform
      const zz = overview.get();
      if (zz < 1) outerRef.current.style.height = `${naturalH.current * zz}px`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const outer = outerRef.current;
    const inner = innerRef.current;
    const root = document.documentElement;

    const top = () => outer.getBoundingClientRect().top;

    const detach = overview.attach({
      draw(zz, contentY, screenY) {
        const zoomed = zz < 1;
        inner.style.transform = zoomed ? `scale(${zz})` : "";
        outer.style.height = zoomed ? `${naturalH.current * zz}px` : "";
        outer.style.setProperty("--z", zz);
        root.style.setProperty("--zoom", zz);
        // Keep the anchored point of the page at `screenY`.
        const outerTop = top() + window.scrollY;
        window.scrollTo({
          top: outerTop + contentY * zz - screenY,
          behavior: "instant",
        });
      },
      anchorAt: (screenY) => ({
        contentY: (screenY - top()) / overview.get(),
        from: screenY,
      }),
      fitZoom: () =>
        Math.min(
          1,
          Math.max(0.1, (window.innerHeight - FIT_MARGIN) / naturalH.current),
        ),
      reduceMotion: () =>
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });

    // ⌘/Ctrl-scroll and trackpad pinches (which arrive as Ctrl-scroll)
    // zoom the page instead of the browser.
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = Math.max(-50, Math.min(50, e.deltaY));
      overview.zoomTo(overview.get() * Math.exp(-delta * 0.01), {
        anchor: {
          contentY: (e.clientY - top()) / overview.get(),
          from: e.clientY,
        },
        animate: false,
      });
    };

    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditable(e.target)) return;
      if (e.shiftKey && e.code === "Digit1") overview.fit();
      else if (!e.shiftKey && e.code === "Digit0") overview.zoomTo(1);
      else if (e.key === "-") overview.zoomOut();
      else if (e.key === "=" || e.key === "+") overview.zoomIn();
      else return;
      e.preventDefault();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      detach();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      inner.style.transform = "";
      outer.style.height = "";
      root.style.removeProperty("--zoom");
    };
  }, [enabled]);

  const zoomed = z < 1;

  // Zoomed out, presses go to the overview rather than the page.
  const block = (e) => {
    if (!zoomed) return;
    e.preventDefault();
    e.stopPropagation();
  };

  const onClickCapture = (e) => {
    if (!zoomed) return;
    block(e);
    const frame = e.target.closest("[data-frame]");
    const outerTop = outerRef.current.getBoundingClientRect().top;
    if (frame) {
      const frameTop = frame.getBoundingClientRect().top;
      overview.zoomTo(1, {
        anchor: {
          contentY: (frameTop - outerTop) / z,
          from: frameTop,
          to: FRAME_TOP,
        },
      });
    } else {
      overview.zoomTo(1, {
        anchor: { contentY: (e.clientY - outerTop) / z, from: e.clientY },
      });
    }
  };

  return (
    <div
      ref={outerRef}
      className={cn(className, zoomed && "overview")}
      // The browser's scroll anchoring would nudge the scroll as this box
      // changes height mid-zoom, fighting the position set in `draw`.
      style={{ overflowAnchor: "none" }}
      onPointerDownCapture={block}
      onMouseDownCapture={block}
      onDoubleClickCapture={block}
      onDragStartCapture={block}
      onClickCapture={onClickCapture}
    >
      {/* flow-root keeps the page's top margin inside this box, so it
          shrinks with everything else and positions measure true. */}
      <div
        ref={innerRef}
        style={{ display: "flow-root", transformOrigin: "top center" }}
      >
        {children}
      </div>
    </div>
  );
}

function isEditable(el) {
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
  );
}

function useMedia(query) {
  const [matches, setMatches] = useState(
    () => window.matchMedia(query).matches,
  );
  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = () => setMatches(list.matches);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}
