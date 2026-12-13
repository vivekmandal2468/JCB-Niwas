"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { Container } from "@/components/container";

const PROGRESS_STOPS = [0, 0.35, 0.7, 1];

export function TrustBanner() {
  const reduced = useReducedMotion();
  const sectionRef = useRef(null);

  // Wider scroll range + critically damped spring for silky Lenis-compatible scrubbing
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.98", "center 0.42"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 24,
    mass: 0.55,
    restDelta: 0.0005,
  });

  const rotateX = useTransform(smoothProgress, PROGRESS_STOPS, [36, 16, 4, 0]);
  const y = useTransform(smoothProgress, PROGRESS_STOPS, [48, 20, 4, 0]);
  const scale = useTransform(smoothProgress, PROGRESS_STOPS, [0.92, 0.965, 0.992, 1]);
  const cardOpacity = useTransform(smoothProgress, [0, 0.25, 0.6, 1], [0.5, 0.88, 0.98, 1]);

  const photoScale = useTransform(smoothProgress, PROGRESS_STOPS, [1.07, 1.03, 1.008, 1]);
  const sheenOpacity = useTransform(smoothProgress, [0, 0.4, 0.85, 1], [0.24, 0.14, 0.03, 0]);
  const sheenY = useTransform(smoothProgress, PROGRESS_STOPS, ["-20%", "5%", "25%", "38%"]);

  const badgeY = useTransform(smoothProgress, [0.1, 0.5, 0.85, 1], [14, 6, 1, 0]);
  const badgeOpacity = useTransform(smoothProgress, [0.05, 0.55, 1], [0.45, 0.9, 1]);
  const titleY = useTransform(smoothProgress, [0.15, 0.55, 0.9, 1], [18, 7, 1.5, 0]);
  const titleOpacity = useTransform(smoothProgress, [0.1, 0.65, 1], [0.45, 0.9, 1]);

  return (
    <section ref={sectionRef} className="py-14 sm:py-20">
      <Container>
        {/* 3D perspective stage */}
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
                    backfaceVisibility: "hidden",
                    willChange: "transform, opacity",
                  }
            }
            className="relative overflow-hidden rounded-[16px] bg-[#161513] px-6 py-12 text-center shadow-[0_24px_48px_-16px_rgba(22,21,19,0.28)] ring-1 ring-inset ring-[#161513]/15 sm:py-16 dark:bg-[#171717] dark:shadow-[0_24px_48px_-16px_rgba(0,0,0,0.65)] dark:ring-white/[0.12]"
          >
            {/* Hostel photograph background — settles as the lid opens upright */}
            <motion.div
              aria-hidden="true"
              style={
                reduced
                  ? undefined
                  : { scale: photoScale, willChange: "transform" }
              }
              className="absolute inset-0"
            >
              <Image
                src="/JCB.webp"
                alt="Sir Jagdish Chandra Bose Hostel, DTU"
                fill
                sizes="(max-width: 680px) 100vw, 680px"
                className="object-cover object-[center_52%] select-none"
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

            {/* Foreground copy — rises into place with scroll */}
            <div className="relative z-10 flex flex-col items-center">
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
                <span className="font-mono text-[11px] font-semibold tracking-[0.26em] uppercase text-[#FFDD00] dark:text-[#C084FC]">
                  Sir
                </span>
                <h2 className="mt-1 text-[26px] font-bold leading-[1.12] tracking-[-0.03em] text-white sm:text-[34px]">
                  Jagdish Chandra Bose
                </h2>
                <span className="mt-2 font-mono text-[12px] font-semibold tracking-[0.3em] uppercase text-white/85 sm:text-[13px]">
                  Hostel
                </span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
