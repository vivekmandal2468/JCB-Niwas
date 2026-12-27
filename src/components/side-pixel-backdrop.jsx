"use client";

import { useEffect, useState } from "react";
import { PixelBlast } from "@/components/pixel-blast";

/**
 * Renders PixelBlast strictly inside the left & right side gutters outside the
 * 680px centered column on non-mobile viewports (>= 768px / tablet, laptop, PC).
 * Leaves mobile (< 768px) completely untouched with zero background canvas work.
 */
export function SidePixelBackdrop() {
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  if (!desktop) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 hidden md:block">
      {/* Left gutter */}
      <div
        className="pointer-events-auto fixed inset-y-0 left-0 overflow-hidden"
        style={{
          width: "max(0px, calc((100vw - 680px) / 2))",
          maskImage: "linear-gradient(to right, black 0%, black 76%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, black 0%, black 76%, transparent 100%)",
        }}
      >
        <PixelBlast
          cellSize={7}
          coverage={1.05}
          density={0.75}
          speed={0.85}
          className="h-full min-h-0 rounded-none bg-white [--pb-ink:rgba(22,21,19,0.24)] dark:bg-black dark:[--pb-ink:rgba(212,212,216,0.22)]"
        />
      </div>

      {/* Right gutter */}
      <div
        className="pointer-events-auto fixed inset-y-0 right-0 overflow-hidden"
        style={{
          width: "max(0px, calc((100vw - 680px) / 2))",
          maskImage: "linear-gradient(to left, black 0%, black 76%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to left, black 0%, black 76%, transparent 100%)",
        }}
      >
        <PixelBlast
          cellSize={7}
          coverage={1.05}
          density={0.75}
          speed={0.85}
          className="h-full min-h-0 rounded-none bg-white [--pb-ink:rgba(22,21,19,0.24)] dark:bg-black dark:[--pb-ink:rgba(212,212,216,0.22)]"
        />
      </div>
    </div>
  );
}
