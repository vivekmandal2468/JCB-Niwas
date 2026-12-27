"use client";

import { useEffect, useRef, useState } from "react";
import { LiquidMetal } from "@paper-design/shaders-react";
import { useInView, useReducedMotion } from "motion/react";
import { LiquidDots } from "@/components/loader";

function getOrdinalParts(n) {
  const num = Math.max(1, Math.round(n));
  const mod100 = num % 100;
  let suffix = "th";
  if (mod100 < 11 || mod100 > 13) {
    switch (num % 10) {
      case 1:
        suffix = "st";
        break;
      case 2:
        suffix = "nd";
        break;
      case 3:
        suffix = "rd";
        break;
      default:
        suffix = "th";
    }
  }
  return { formatted: num.toLocaleString("en-IN"), suffix };
}

/**
 * Real visitor counter wrapped in an animated @paper-design/shaders-react LiquidMetal border.
 * Increments once per unique visitor (anonymous or signed-in) via HttpOnly cookie + localStorage + Supabase RPC.
 */
export function VisitorBadge() {
  const wrapRef = useRef(null);
  const fetchedRef = useRef(false);
  const inView = useInView(wrapRef, { amount: 0 });
  const reduced = useReducedMotion();

  const [mounted, setMounted] = useState(false);
  const [count, setCount] = useState(null);

  useEffect(() => {
    setMounted(true);
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    async function syncVisitor() {
      try {
        const storedId = window.localStorage.getItem("jcb-visitor-id") || "";
        const res = await fetch("/api/visitors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId: storedId }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data?.count === "number") {
          setCount(data.count);
        }
        if (typeof data?.visitorId === "string" && data.visitorId) {
          window.localStorage.setItem("jcb-visitor-id", data.visitorId);
        }
      } catch {
        // Silently degrade if offline
      }
    }

    syncVisitor();
  }, []);

  const parts = count !== null ? getOrdinalParts(count) : null;
  const shaderSpeed = mounted && inView && !reduced ? 0.85 : 0;

  return (
    <div ref={wrapRef} className="flex justify-center">
      <div className="relative inline-flex overflow-hidden rounded-full p-[3px] shadow-[0_6px_24px_-8px_rgba(147,129,255,0.28)] sm:p-[4px] dark:shadow-[0_0_28px_-4px_rgba(147,129,255,0.34)]">
        {/* Liquid Metal Paper Shader Border */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full bg-gradient-to-r from-[#9381FF] via-[#B8B8FF] to-[#F8F7FF]"
        >
          {mounted && (
            <LiquidMetal
              shape="none"
              colorBack="#1d183b"
              colorTint="#9381FF"
              repetition={2}
              softness={0.28}
              distortion={0.14}
              contour={0.4}
              angle={70}
              shiftRed={0.35}
              shiftBlue={0.15}
              scale={1}
              speed={shaderSpeed}
              style={{ width: "100%", height: "100%" }}
            />
          )}
        </span>

        {/* Inner Pill: previous 23px size on mobile, bold 17px proportion on sm:+ (tablet/laptop/desktop) */}
        <div className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[23px] font-medium text-[#161513] sm:gap-2 sm:px-8 sm:py-3.5 sm:text-[17px] sm:font-semibold dark:bg-black dark:text-white">
          <span className="text-[#57544D] sm:text-[#161513] dark:text-[#FAFAFA]/85 dark:sm:text-white">
            You are the
          </span>
          {parts ? (
            <span className="inline-flex items-baseline font-mono font-semibold tabular-nums text-[#161513] dark:text-white">
              <span>{parts.formatted}</span>
              <span className="ml-0.5 text-[11px] font-medium text-[#57544D] sm:text-[13px] sm:font-semibold dark:text-[#A1A1A1] dark:sm:text-white/85">
                {parts.suffix}
              </span>
            </span>
          ) : (
            <LiquidDots size="xs" />
          )}
          <span className="text-[#57544D] sm:text-[#161513] dark:text-[#FAFAFA]/85 dark:sm:text-white">
            visitor
          </span>
        </div>
      </div>
    </div>
  );
}
