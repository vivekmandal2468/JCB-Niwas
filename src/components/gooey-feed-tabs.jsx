"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";

const SPRING = { type: "spring", stiffness: 360, damping: 28 };

/**
 * Solid filled Flame icon representing active/live hostel issues.
 */
function LiveFlameIcon({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12.9 2.3a.75.75 0 0 0-1.28.43c-.23 1.72-.96 3.1-2.19 4.33-.44.44-.85.85-1.21 1.24C6.64 10 5.5 11.74 5.5 14a6.5 6.5 0 1 0 13 0c0-2.55-1.08-4.7-2.42-6.5a15.3 15.3 0 0 0-3.18-5.2ZM12 18.5a2.75 2.75 0 0 1-2.75-2.75c0-1.06.56-1.95 1.45-2.85.39-.4.77-.8 1.07-1.23.22-.31.68-.31.9 0 .35.5.84 1.03 1.22 1.47.55.64.86 1.5.86 2.61A2.75 2.75 0 0 1 12 18.5Z" />
    </svg>
  );
}

/**
 * Solid filled Archive/Verified Box icon representing past confirmed/closed issues.
 */
function PastArchiveIcon({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M4.5 4A2.5 2.5 0 0 0 2 6.5v1A1.5 1.5 0 0 0 3.5 9h17A1.5 1.5 0 0 0 22 7.5v-1A2.5 2.5 0 0 0 19.5 4h-15Z" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3.5 10.5h17v7A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-7Zm11.78 2.72a.75.75 0 0 1 0 1.06l-3.75 3.75a.75.75 0 0 1-1.06 0l-1.75-1.75a.75.75 0 1 1 1.06-1.06L11 16.44l3.22-3.22a.75.75 0 0 1 1.06 0Z"
      />
    </svg>
  );
}

/**
 * Exact gooey two-circle metaball switcher matching the reference pill aesthetic:
 * - Active circle expands with a crisp white inner disc and solid dark icon.
 * - Inactive circle shrinks on the soft gray track with a muted icon.
 * - Clicking the inactive circle switches tabs; clicking the active circle toggles Sort & Filter.
 */
export function GooeyFeedTabs({ activeTab, onClickTab }) {
  const reduced = !!useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `${uid}-feed-goo`;

  const isLive = activeTab === "live";
  const transition = reduced ? { duration: 0 } : SPRING;

  return (
    <div className="relative h-[74px] w-[128px] select-none">
      {/* Gooey metaball background track */}
      <svg
        aria-hidden="true"
        viewBox="0 0 128 74"
        className="pointer-events-none absolute inset-0 size-full overflow-visible text-[#F8F7FF] dark:text-[#1D1B29]"
      >
        <defs>
          <filter
            id={filterId}
            x="-35%"
            y="-35%"
            width="170%"
            height="170%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
              result="goo"
            />
          </filter>
        </defs>

        <g filter={`url(#${filterId})`} fill="currentColor">
          <motion.circle
            cx={37}
            cy={37}
            animate={{ r: isLive ? 30 : 21 }}
            transition={transition}
          />
          <motion.circle
            cx={91}
            cy={37}
            animate={{ r: isLive ? 21 : 30 }}
            transition={transition}
          />
        </g>

        {/* Crisp inner white disc for the active circle */}
        <motion.circle
          cy={37}
          r={23}
          animate={{ cx: isLive ? 37 : 91 }}
          transition={transition}
          className="fill-white dark:fill-white"
        />
      </svg>

      {/* Interactive Left (Live) & Right (Past) Icon Buttons */}
      <button
        type="button"
        aria-label="Live issues"
        aria-pressed={isLive}
        title="Live issues"
        onClick={() => onClickTab("live")}
        className="absolute left-[7px] top-[7px] z-10 grid size-[60px] cursor-pointer place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9381FF] dark:focus-visible:ring-[#B8B8FF]"
      >
        <LiveFlameIcon
          className={`size-[21px] transition-colors duration-200 ${
            isLive
              ? "text-[#9381FF]"
              : "text-[#B8B8FF] hover:text-[#9381FF] dark:text-[#787496] dark:hover:text-[#B8B8FF]"
          }`}
        />
      </button>

      <button
        type="button"
        aria-label="Past issues"
        aria-pressed={!isLive}
        title="Past issues"
        onClick={() => onClickTab("past")}
        className="absolute right-[7px] top-[7px] z-10 grid size-[60px] cursor-pointer place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9381FF] dark:focus-visible:ring-[#B8B8FF]"
      >
        <PastArchiveIcon
          className={`size-[20px] transition-colors duration-200 ${
            !isLive
              ? "text-[#9381FF]"
              : "text-[#B8B8FF] hover:text-[#9381FF] dark:text-[#787496] dark:hover:text-[#B8B8FF]"
          }`}
        />
      </button>
    </div>
  );
}
