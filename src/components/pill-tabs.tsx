"use client";

/**
 * PillTabs, adapted from https://motion-brew.com/components/pill-tabs
 *
 * Rubber-band sliding pill tab bar using motion/react with horizontal velocity
 * motion blur, keyboard navigation (ArrowLeft/ArrowRight/Home/End), and
 * JCB Niwas light/dark theme styling.
 */

import * as React from "react";
import { type ClassValue, clsx } from "clsx";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  useVelocity,
} from "motion/react";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export interface PillTab {
  id: string;
  label: string;
  badge?: number;
}

export interface PillTabsProps {
  tabs?: PillTab[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (id: string) => void;
  stretch?: number;
  blur?: number;
  label?: string;
  className?: string;
}

export const PillTabs = React.forwardRef<HTMLDivElement, PillTabsProps>(
  function PillTabs(
    {
      tabs = [],
      defaultValue,
      value: valueProp,
      onValueChange,
      stretch = 0.45,
      blur = 6,
      label = "Sections",
      className,
    },
    forwardedRef,
  ) {
    const reduceMotion = !!useReducedMotion();
    const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
    const filterId = `pill-blur-${uid}`;
    const track = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(forwardedRef, () => track.current as HTMLDivElement);
    const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
    const blurNode = React.useRef<SVGFEGaussianBlurElement>(null);

    const [inner, setInner] = React.useState(defaultValue ?? tabs[0]?.id ?? "");
    const value = valueProp ?? inner;
    const index = Math.max(
      0,
      tabs.findIndex((t) => t.id === value),
    );
    const placed = React.useRef(false);
    const fromWidth = React.useRef(0);
    const toWidth = React.useRef(0);
    const [height, setHeight] = React.useState(0);

    const left = useMotionValue(0);
    const right = useMotionValue(0);
    const capX = useTransform(right, (r) => r - height);
    const midX = useTransform(left, (l) => l + height / 2);
    const midScale = useTransform([left, right], ([l, r]) =>
      Math.max(0, (r as number) - (l as number) - height),
    );

    const thin = useTransform([left, right], ([l, r]) => {
      if (reduceMotion) return 1;
      const w = (r as number) - (l as number);
      const rest = Math.max(fromWidth.current, toWidth.current, 1);
      const over = Math.max(0, w - rest) / rest;
      return 1 - Math.min(0.18, over * 0.35);
    });

    const center = useTransform(
      [left, right],
      ([l, r]) => ((l as number) + (r as number)) / 2,
    );
    const speed = useVelocity(center);
    useMotionValueEvent(speed, "change", (v) => {
      const sd =
        blur > 0 && !reduceMotion ? Math.min(blur, Math.abs(v) / 420) : 0;
      blurNode.current?.setAttribute("stdDeviation", `${sd.toFixed(2)} 0`);
    });

    const select = (id: string) => {
      if (valueProp === undefined) setInner(id);
      onValueChange?.(id);
    };

    const moveTo = React.useCallback(
      (instant: boolean) => {
        const tab = tabRefs.current[index];
        if (!tab) return;
        const l = tab.offsetLeft;
        const r = l + tab.offsetWidth;
        setHeight(tab.offsetHeight);
        if (instant || reduceMotion) {
          left.set(l);
          right.set(r);
          return;
        }
        const goingRight = l > left.get();
        const amount = Math.min(1, Math.max(0, stretch));
        fromWidth.current = right.get() - left.get();
        toWidth.current = r - l;
        const mass = 0.8;
        const critical = (k: number) => 2 * Math.sqrt(k * mass);
        const leadStiffness = 640;
        const trailStiffness = 700 - 540 * amount;
        const lead = {
          type: "spring" as const,
          stiffness: leadStiffness,
          damping: critical(leadStiffness) * 0.95,
          mass,
        };
        const trail = {
          type: "spring" as const,
          stiffness: trailStiffness,
          damping: critical(trailStiffness) * 0.9,
          mass,
          delay: 0.13 * amount,
        };
        animate(left, l, goingRight ? trail : lead);
        animate(right, r, goingRight ? lead : trail);
      },
      [index, left, right, reduceMotion, stretch],
    );

    React.useLayoutEffect(() => {
      moveTo(!placed.current);
      placed.current = true;
    }, [moveTo]);

    React.useEffect(() => {
      const el = track.current;
      if (!el || typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(() => moveTo(true));
      ro.observe(el);
      return () => ro.disconnect();
    }, [moveTo]);

    const focusTab = (i: number) => {
      if (tabs.length === 0) return;
      const t = tabs[(i + tabs.length) % tabs.length]!;
      select(t.id);
      tabRefs.current[(i + tabs.length) % tabs.length]?.focus();
    };

    return (
      <div
        ref={track}
        role="tablist"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") (e.preventDefault(), focusTab(index + 1));
          if (e.key === "ArrowLeft") (e.preventDefault(), focusTab(index - 1));
          if (e.key === "Home") (e.preventDefault(), focusTab(0));
          if (e.key === "End") (e.preventDefault(), focusTab(tabs.length - 1));
        }}
        className={cn(
          "relative inline-flex w-max items-center gap-1 rounded-full bg-[#F8F7FF] p-1 ring-1 ring-inset ring-[#B8B8FF]/55 dark:bg-white/[0.06] dark:ring-white/[0.1]",
          className,
        )}
      >
        <svg aria-hidden className="absolute size-0">
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur ref={blurNode} stdDeviation="0 0" />
          </filter>
        </svg>

        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-1 left-0 w-full"
          style={{
            filter: `url(#${filterId}) drop-shadow(0 1px 2px rgba(22,21,19,0.08)) drop-shadow(0 6px 14px rgba(147,129,255,0.22))`,
            scaleY: thin,
          }}
        >
          <motion.span
            className="absolute left-0 top-0 rounded-full bg-white dark:bg-[#242426]"
            style={{ x: left, width: height, height }}
          />
          <motion.span
            className="absolute left-0 top-0 w-px origin-left bg-white dark:bg-[#242426]"
            style={{ x: midX, scaleX: midScale, height }}
          />
          <motion.span
            className="absolute left-0 top-0 rounded-full bg-white dark:bg-[#242426]"
            style={{ x: capX, width: height, height }}
          />
        </motion.span>

        {tabs.map((tab, i) => {
          const active = i === index;
          return (
            <motion.button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${tab.id}`}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => select(tab.id)}
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
              className={cn(
                "relative z-10 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium whitespace-nowrap outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#9381FF]",
                active
                  ? "text-[#161513] dark:text-white"
                  : "text-[#57544D] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white",
              )}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <motion.span
                  initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={cn(
                    "grid h-4 min-w-4 place-items-center rounded-full px-1 font-mono text-[10px] font-semibold tabular-nums",
                    active
                      ? "bg-[#9381FF] text-white"
                      : "bg-[#161513]/[0.08] text-[#161513] dark:bg-white/[0.14] dark:text-white",
                  )}
                >
                  {tab.badge}
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </div>
    );
  },
);
