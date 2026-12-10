"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/app/lib/utils";

const SIZE_CLASSES = {
  xs: "h-3.5 w-9",
  sm: "h-[18px] w-12",
  md: "h-6 w-16",
  lg: "h-9 w-24",
};

const LIQUID_TIMES = [0, 0.16, 0.48, 0.82, 1];
const LIQUID_EASE = [
  [0.22, 1, 0.36, 1],
  [0.65, 0, 0.35, 1],
  [0.32, 0, 0.15, 1],
  [0.22, 1, 0.36, 1],
];

/**
 * Gooey SVG metaball loader (Liquid Dots) inspired by @amicro/liquid-dots.
 * Inherits current text color (`currentColor`) so it adapts seamlessly across
 * Light (#161513), Dark (#FFFFFF / #C084FC), and solid button surfaces.
 */
export function LiquidDots({ size = "md", className = "" }) {
  const reduced = !!useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `${uid}-liquid-dots`;
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md;

  if (reduced) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 96 36"
        className={cn(
          "shrink-0 text-[#161513] dark:text-white",
          sizeClass,
          className
        )}
      >
        {[24, 48, 72].map((cx, index) => (
          <motion.circle
            key={cx}
            cx={cx}
            cy={18}
            r={5.5}
            fill="currentColor"
            animate={{ opacity: [0.35, 1, 0.35] }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              delay: index * 0.2,
              ease: "easeInOut",
            }}
          />
        ))}
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 36"
      className={cn(
        "shrink-0 overflow-visible text-[#161513] dark:text-white",
        sizeClass,
        className
      )}
    >
      <defs>
        <filter
          id={filterId}
          x="-40%"
          y="-100%"
          width="180%"
          height="300%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="3.4" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
            result="goo"
          />
        </filter>
      </defs>

      <g filter={`url(#${filterId})`}>
        {/* Left droplet */}
        <motion.circle
          cy={18}
          fill="currentColor"
          initial={{ cx: 43, r: 7.4 }}
          animate={{
            cx: [43, 43, 20, 43, 43],
            r: [7.4, 7.4, 5.6, 7.4, 7.4],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            times: LIQUID_TIMES,
            ease: LIQUID_EASE,
          }}
        />

        {/* Center anchor droplet (volume grows as outer drops coalesce) */}
        <motion.circle
          cx={48}
          cy={18}
          fill="currentColor"
          initial={{ r: 7.8 }}
          animate={{
            r: [7.8, 7.8, 5.4, 7.8, 7.8],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            times: LIQUID_TIMES,
            ease: LIQUID_EASE,
          }}
        />

        {/* Right droplet */}
        <motion.circle
          cy={18}
          fill="currentColor"
          initial={{ cx: 53, r: 7.4 }}
          animate={{
            cx: [53, 53, 76, 53, 53],
            r: [7.4, 7.4, 5.6, 7.4, 7.4],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            times: LIQUID_TIMES,
            ease: LIQUID_EASE,
          }}
        />
      </g>
    </svg>
  );
}

/**
 * Standard JCB Niwas Loader used across every loading state (inline, buttons,
 * sections, dialogs, and full-screen transitions).
 *
 * Variants:
 * - "inline"     : Compact horizontal/vertical indicator for buttons & cards
 * - "section"    : Centered block with generous vertical breathing room
 * - "fullscreen" : Fixed frosted backdrop overlay for route/auth transitions
 */
export function Loader({
  size,
  variant = "inline",
  label,
  className = "",
  dotsClassName = "",
}) {
  const resolvedSize =
    size ?? (variant === "fullscreen" ? "lg" : variant === "section" ? "md" : "sm");

  if (variant === "fullscreen") {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label || "Loading"}
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-3.5 bg-white/85 px-6 backdrop-blur-md dark:bg-black/85 ${className}`}
      >
        <LiquidDots size={resolvedSize} className={dotsClassName} />
        {label ? (
          <p className="font-mono text-[12px] tracking-[0.04em] text-[#57544D] dark:text-[#A1A1A1]">
            {label}
          </p>
        ) : (
          <span className="sr-only">Loading</span>
        )}
      </div>
    );
  }

  if (variant === "section") {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label || "Loading"}
        className={`flex flex-col items-center justify-center gap-3 py-16 text-center sm:py-24 ${className}`}
      >
        <LiquidDots size={resolvedSize} className={dotsClassName} />
        {label ? (
          <p className="font-mono text-[12px] tracking-[0.04em] text-[#57544D] dark:text-[#A1A1A1]">
            {label}
          </p>
        ) : (
          <span className="sr-only">Loading</span>
        )}
      </div>
    );
  }

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={label || "Loading"}
      className={`inline-flex items-center justify-center gap-2 ${className}`}
    >
      <LiquidDots size={resolvedSize} className={dotsClassName} />
      {label ? (
        <span className="text-[13px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
          {label}
        </span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </span>
  );
}
