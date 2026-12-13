"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BorderBeam } from "border-beam";
import { useReducedMotion } from "motion/react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { SakuraRain } from "@/components/sakura-rain";
import { playCue } from "@/lib/sound";

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Top-most hero pill badge ("DTU" chip + "J.C. Bose Hostel Portal")
 * wrapped with `border-beam` (`size="line"`) for the bottom-only traveling glow.
 * Surprise Easter egg: tapping the pill triggers a temporary SakuraRain shower.
 */
export function HeroPill({
  badge = "DTU",
  label = "J.C. Bose Hostel Portal",
  href,
  showDot = false,
  className,
}) {
  const reduced = useReducedMotion();
  const [isDark, setIsDark] = useState(false);
  const [sakuraActive, setSakuraActive] = useState(false);

  function handleTriggerSakura() {
    if (sakuraActive) return;
    playCue("ready");
    setSakuraActive(true);
  }

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains("dark"));
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const pillClasses = cn(
    "inline-flex select-none items-center gap-2.5 rounded-full bg-[#F5F5F5] py-1 pl-1 pr-3.5 text-[#161513] ring-1 ring-inset ring-[#161513]/[0.08] transition-[background-color,transform] duration-200 hover:bg-[#EFEFED] dark:bg-[#171717] dark:text-[#FAFAFA] dark:ring-white/[0.1] dark:hover:bg-[#1f1f1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] dark:focus-visible:ring-white/40",
    sakuraActive ? "cursor-default" : "cursor-pointer active:scale-[0.98]",
    className,
  );

  const innerContent = (
    <>
      {badge && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold tracking-[-0.01em] text-[#161513] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-inset ring-[#161513]/[0.05] dark:bg-white/[0.12] dark:text-white dark:shadow-none dark:ring-white/[0.08]">
          {showDot && (
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-[#161513] dark:bg-[#C084FC]"
            />
          )}
          {badge}
        </span>
      )}
      <span className="text-[13px] font-normal text-[#57544D] dark:text-[#A1A1A1]">
        {label}
      </span>
    </>
  );

  const pillElement = href ? (
    <Link
      href={href}
      onClick={handleTriggerSakura}
      className={pillClasses}
    >
      {innerContent}
    </Link>
  ) : (
    <button
      type="button"
      onClick={handleTriggerSakura}
      className={pillClasses}
    >
      {innerContent}
    </button>
  );

  return (
    <>
      <BorderBeam
        size="line"
        colorVariant="colorful"
        theme={isDark ? "dark" : "light"}
        borderRadius={9999}
        active={!reduced}
        className="inline-block"
      >
        {pillElement}
      </BorderBeam>

      {sakuraActive && (
        <SakuraRain
          active
          durationMs={6500}
          onDone={() => setSakuraActive(false)}
        />
      )}
    </>
  );
}
