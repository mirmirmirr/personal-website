import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowRightIcon, ImageIcon } from "@radix-ui/react-icons";

import Image from "../components/Image";
import ResizableBox from "../components/ResizeableBox";
import Projects from "./Projects";

export default function Landing() {
  const [vw, setVw] = useState(
    typeof window !== "undefined" ? window.innerWidth : 0,
  );
  const isSmallScreen = vw < 640;

  useEffect(() => {
    const handleResize = () => setVw(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="relative">
      {/* Hero: an Intro frame and a placed photo, side by side on wider
          screens and stacked on phones. */}
      <div className="mt-4 mb-20 grid items-start gap-10 md:mt-16 md:mb-28 md:grid-cols-12 md:gap-6">
        <div className="md:col-span-8">
          <ResizableBox
            dragging={!isSmallScreen}
            resizable={!isSmallScreen}
            label="Intro"
          >
            {/* Sized against the frame, so the name scales as it's resized. */}
            <div className="@container p-5 md:p-8">
              <p className="text-lg md:text-xl">Hello! My name is</p>
              <h1 className="-ml-[0.04em] text-[21cqw] leading-[1.1] font-normal underline decoration-blue decoration-[max(2px,0.025em)] underline-offset-[0.12em]">
                Miranda
              </h1>
              <p className="mt-6 max-w-[36ch] text-base md:text-lg">
                I&apos;m a software engineer at{" "}
                <span className="font-bold">Bloomberg</span> on the{" "}
                <span className="font-bold">CalcrtX Orchestration</span> team.
                I studied computer science and information technology and web
                sciences at Rensselaer Polytechnic Institute.
              </p>
              <Link
                to="/about"
                className="group mt-3 inline-flex items-center gap-2 text-[#0071D5] hover:underline dark:text-blue"
              >
                more about me
                <ArrowRightIcon
                  aria-hidden="true"
                  className="h-5 w-5 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </ResizableBox>
        </div>

        {/* The photo sits like an image placed on the canvas, with its
            layer name above it. */}
        <div className="md:col-span-4 md:mt-24">
          <div
            aria-hidden="true"
            className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-muted"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            miranda.png
          </div>
          <Image
            src="/pictures/miranda.png"
            alt="Miranda"
            className="aspect-[1260/1320] w-full bg-frame shadow-[0_0_0_1px_var(--line)]"
            priority={true}
          />
        </div>
      </div>

      <Projects />
    </div>
  );
}
