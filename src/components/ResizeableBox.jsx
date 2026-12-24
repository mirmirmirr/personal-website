// src/components/ResizableBox.jsx
import { Rnd } from "react-rnd";
import { FrameIcon } from "@radix-ui/react-icons";

export default function ResizableBox({
  children,
  dragging = true,
  width = "100%",
  height = "80%",
  label,
}) {
  return (
    <Rnd
      disableDragging={!dragging}
      size={{ width, height }}
      style={{ position: "relative" }}
      className="border-2 border-blue md:pb-30"
    >
      {label && (
        <span className="absolute -top-7 left-0 flex items-center gap-1.5 text-[13px] font-medium text-blue">
          <FrameIcon aria-hidden="true" className="h-3.5 w-3.5" />
          {label}
        </span>
      )}
      <div>{children}</div>

      {/* Draggable corners */}
      {["top-left", "top-right", "bottom-left", "bottom-right"].map(
        (corner) => {
          const position = {
            "top-left": { top: -8, left: -8 },
            "top-right": { top: -8, right: -8 },
            "bottom-left": { bottom: -8, left: -8 },
            "bottom-right": { bottom: -8, right: -8 },
          }[corner];

          return (
            <div
              key={corner}
              className="absolute h-[15px] w-[15px] border-2 border-blue bg-background"
              style={position}
            ></div>
          );
        },
      )}
    </Rnd>
  );
}
