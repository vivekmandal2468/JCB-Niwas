"use client";

import { useEffect, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { PhotoPixels } from "@/components/team-member-card";

const GLIDE = [0.22, 1, 0.36, 1];
const TILT = { stiffness: 260, damping: 24, mass: 0.6 };

export function DevelopedByCard() {
  const still = !!useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const rx = useSpring(0, TILT);
  const ry = useSpring(0, TILT);
  const zoom = useSpring(1, TILT);
  const gx = useSpring(50, TILT);
  const gy = useSpring(50, TILT);
  const shine = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.32), transparent 55%)`;

  function onPhotoMove(e) {
    if (still) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 12);
    rx.set(-(py - 0.5) * 10);
    gx.set(px * 100);
    gy.set(py * 100);
    zoom.set(1.04);
  }

  function onPhotoLeave() {
    rx.set(0);
    ry.set(0);
    zoom.set(1);
    gx.set(50);
    gy.set(50);
    setHovered(false);
  }

  const quiet = hovered || tapped;

  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.08, ease: GLIDE }}
      className="mt-6 w-full max-w-[400px] rounded-[24px] bg-white p-3 text-[#161513] ring-1 ring-inset ring-[#161513]/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_16px_40px_-16px_rgba(0,0,0,0.18)] dark:bg-[#171717] dark:text-white dark:ring-white/[0.1] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)]"
    >
      {/* Large Cutout Portrait with Hostel Staff PhotoPixels + 3D Tilt */}
      <div
        style={{ perspective: 800 }}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={onPhotoMove}
        onPointerLeave={onPhotoLeave}
        onClick={() => setTapped((prev) => !prev)}
      >
        <motion.div
          className="relative h-[340px] w-full overflow-hidden rounded-[18px] bg-gradient-to-b from-[#9381FF]/25 via-[#B8B8FF]/30 to-[#F8F7FF] ring-1 ring-inset ring-[#161513]/[0.06] sm:h-[380px] dark:bg-[#0B0B0B] dark:bg-none dark:ring-white/[0.08]"
          style={{ rotateX: rx, rotateY: ry }}
          initial={
            still ? false : { opacity: 0, scale: 1.06, filter: "blur(8px)" }
          }
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.6, ease: GLIDE }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 left-1/2 size-56 -translate-x-1/2 rounded-full bg-white/75 blur-2xl dark:bg-[#9381FF]/24"
          />

          <motion.img
            src="/myPic.webp"
            alt="Developed with love"
            draggable={false}
            style={{ scale: zoom }}
            className="absolute inset-x-0 bottom-0 mx-auto h-[95%] w-full select-none object-contain object-bottom"
          />

          <PhotoPixels
            color={isDark ? "#B8B8FF" : "#9381FF"}
            quiet={quiet}
            still={still}
            cell={6}
            shape="square"
            speed={1}
            area={0.9}
            density={0.85}
            opacity={0.95}
            rest={0.22}
          />

          {!still && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ backgroundImage: shine }}
            />
          )}
        </motion.div>
      </div>

      {/* Only "Developed with love" */}
      <div className="flex items-center justify-center gap-2 pt-3 pb-1 text-center">
        <span className="text-[13.5px] font-medium tracking-[-0.01em] text-[#57544D] dark:text-[#A1A1A1]">
          Developed with love
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="size-3.5 text-[#9381FF] dark:text-[#B8B8FF]"
        >
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      </div>
    </motion.div>
  );
}
