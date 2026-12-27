"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { Container } from "@/components/container";

const PROGRESS_STOPS = [0, 0.24, 0.45, 0.62, 1];
const HOVER_SPRING = { stiffness: 260, damping: 22, mass: 0.7 };
const MAX_TILT = 8;
const HOVER_SCALE = 1.02;

export function TrustBanner() {
  const reduced = useReducedMotion();
  const sectionRef = useRef(null);

  // Full viewport pass: opens upright smoothly on entry, sits crisp in the middle,
  // and pitches gently on exit — giving mobile users automatic 3D depth on scroll.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.98", "end 0.02"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 24,
    mass: 0.55,
    restDelta: 0.0005,
  });

  const rotateX = useTransform(smoothProgress, PROGRESS_STOPS, [34, 10, 0, 0, -14]);
  const y = useTransform(smoothProgress, PROGRESS_STOPS, [44, 12, 0, 0, -8]);
  const scale = useTransform(smoothProgress, PROGRESS_STOPS, [0.92, 0.975, 1, 1, 0.965]);
  const cardOpacity = useTransform(smoothProgress, [0, 0.2, 0.45, 0.85, 1], [0.5, 0.94, 1, 1, 0.85]);

  const photoScale = useTransform(smoothProgress, PROGRESS_STOPS, [1.07, 1.02, 1, 1, 1.03]);
  const sheenOpacity = useTransform(smoothProgress, [0, 0.28, 0.48, 1], [0.24, 0.08, 0, 0]);
  const sheenY = useTransform(smoothProgress, PROGRESS_STOPS, ["-20%", "15%", "38%", "38%", "48%"]);

  const badgeY = useTransform(smoothProgress, [0.05, 0.26, 0.45, 1], [14, 4, 0, 0]);
  const badgeOpacity = useTransform(smoothProgress, [0.04, 0.3, 1], [0.45, 0.96, 1]);
  const titleY = useTransform(smoothProgress, [0.08, 0.3, 0.48, 1], [18, 5, 0, 0]);
  const titleOpacity = useTransform(smoothProgress, [0.06, 0.34, 1], [0.45, 0.96, 1]);

  // Lightweight 3D tilt (works for desktop mouse hover + mobile touch/drag, 0 extra packages)
  const nx = useMotionValue(0.5);
  const ny = useMotionValue(0.5);
  const hover = useSpring(0, HOVER_SPRING);
  const hoverRotateX = useSpring(
    useTransform(ny, [0, 1], [MAX_TILT, -MAX_TILT]),
    HOVER_SPRING
  );
  const hoverRotateY = useSpring(
    useTransform(nx, [0, 1], [-MAX_TILT, MAX_TILT]),
    HOVER_SPRING
  );
  const hoverScale = useTransform(hover, [0, 1], [1, HOVER_SCALE]);
  const contentShiftX = useSpring(useTransform(nx, [0, 1], [-5, 5]), HOVER_SPRING);
  const contentShiftY = useSpring(useTransform(ny, [0, 1], [-4, 4]), HOVER_SPRING);

  function updateTiltFromPointer(event) {
    if (reduced) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xRatio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const yRatio = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    nx.set(xRatio);
    ny.set(yRatio);
    hover.set(1);
  }

  function resetTilt() {
    nx.set(0.5);
    ny.set(0.5);
    hover.set(0);
  }

  return (
    <section ref={sectionRef} className="py-12 sm:py-16">
      <Container>
        {/* 3D perspective scroll stage */}
        <div style={{ perspective: "1200px" }}>
          <motion.div
            style={
              reduced
                ? undefined
                : {
                    opacity: cardOpacity,
                    rotateX,
                    y,
                    scale,
                    transformOrigin: "bottom center",
                    transformStyle: "preserve-3d",
                    backfaceVisibility: "hidden",
                    willChange: "transform, opacity",
                  }
            }
          >
            {/* 3D hover tilt stage */}
            <div style={{ perspective: "900px" }}>
              <motion.div
                onPointerDown={updateTiltFromPointer}
                onPointerMove={updateTiltFromPointer}
                onPointerUp={resetTilt}
                onPointerCancel={resetTilt}
                onPointerLeave={resetTilt}
                style={
                  reduced
                    ? undefined
                    : {
                        rotateX: hoverRotateX,
                        rotateY: hoverRotateY,
                        scale: hoverScale,
                        transformStyle: "preserve-3d",
                        touchAction: "pan-y",
                        willChange: "transform",
                      }
                }
                className="relative overflow-hidden rounded-[16px] bg-[#161513] px-6 py-12 text-center select-none shadow-[0_24px_48px_-16px_rgba(22,21,19,0.28)] ring-1 ring-inset ring-[#161513]/15 sm:px-10 sm:py-20 dark:bg-[#171717] dark:shadow-[0_24px_48px_-16px_rgba(0,0,0,0.65)] dark:ring-white/[0.12]"
              >
            {/* Hostel photograph background — settles as the lid opens upright */}
            <motion.div
              aria-hidden="true"
              style={
                reduced
                  ? undefined
                  : { scale: photoScale, willChange: "transform" }
              }
              className="pointer-events-none absolute inset-0"
            >
              <Image
                src="/JCB.webp"
                alt="Sir Jagdish Chandra Bose Hostel, DTU"
                fill
                sizes="(max-width: 680px) 100vw, 680px"
                className="object-cover object-[center_52%] select-none"
                draggable={false}
                priority={false}
              />
            </motion.div>

            {/* Multi-stop gradient scrim for crisp text contrast over bright sunset & sandstone */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#161513]/60 via-[#161513]/68 to-[#161513]/85 dark:from-black/65 dark:via-black/72 dark:to-black/90"
            />

            {/* Screen-angle light sheen sweeping down as the display opens */}
            {!reduced && (
              <motion.div
                aria-hidden="true"
                style={{ opacity: sheenOpacity, y: sheenY }}
                className="pointer-events-none absolute inset-x-0 -top-1/2 h-full bg-gradient-to-b from-white/25 via-white/5 to-transparent"
              />
            )}

            {/* Subtle inner hairline highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[16px] ring-1 ring-inset ring-white/15 dark:ring-white/10"
            />

            {/* Foreground copy — rises into place with scroll + subtle 3D parallax */}
            <motion.div
              style={
                reduced
                  ? undefined
                  : { x: contentShiftX, y: contentShiftY, willChange: "transform" }
              }
              className="relative z-10 flex flex-col items-center"
            >
              <motion.span
                style={reduced ? undefined : { opacity: badgeOpacity, y: badgeY }}
                className="inline-flex items-center rounded-full bg-black/35 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-white/90 ring-1 ring-inset ring-white/15 backdrop-blur-sm"
              >
                Trusted by 1000+ students
              </motion.span>

              <motion.div
                style={reduced ? undefined : { opacity: titleOpacity, y: titleY }}
                className="mt-5 flex flex-col items-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
              >
                <span className="font-mono text-[11px] font-semibold tracking-[0.26em] uppercase text-[#B8B8FF] dark:text-[#B8B8FF]">
                  Sir
                </span>
                <h2 className="mt-1 text-[26px] font-bold leading-[1.12] tracking-[-0.03em] text-white sm:text-[34px]">
                  Jagdish Chandra Bose
                </h2>
                <span className="mt-2 font-mono text-[12px] font-semibold tracking-[0.3em] uppercase text-white/85 sm:text-[13px]">
                  Hostel
                </span>
              </motion.div>
            </motion.div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
