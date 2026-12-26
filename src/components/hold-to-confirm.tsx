"use client";

/**
 * HoldToConfirm, from https://motion-brew.com/components/hold-to-confirm
 *
 * Trigger: press and hold. Holding the button fills it left to right.
 * Releasing early springs back cleanly; completing draws a checkmark and calls onConfirm.
 */

import * as React from "react";
import { type ClassValue, clsx } from "clsx";
import { ShieldCheck } from "lucide-react";
import {
  animate,
  AnimatePresence,
  type AnimationPlaybackControls,
  type HTMLMotionProps,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const SWAP = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { type: "spring", stiffness: 500, damping: 32 },
} as const;
const DRAIN = { type: "spring", stiffness: 300, damping: 30 } as const;
const DONE = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.18 },
} as const;
const LETTER = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 520, damping: 34 },
  },
} as const;

function DrawnCheck() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <motion.path
        d="M20 6 9 17l-5-5"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: "easeOut", delay: 0.12 }}
      />
    </svg>
  );
}

function Letters({ children }: { children: React.ReactNode }) {
  if (typeof children !== "string") return <>{children}</>;
  return (
    <motion.span
      aria-label={children}
      initial="hidden"
      animate="show"
      transition={{ staggerChildren: 0.02, delayChildren: 0.1 }}
    >
      {Array.from(children).map((char, i) => (
        <motion.span
          key={i}
          aria-hidden
          variants={LETTER}
          className="inline-block whitespace-pre"
        >
          {char}
        </motion.span>
      ))}
    </motion.span>
  );
}

export interface HoldToConfirmProps extends Omit<
  HTMLMotionProps<"button">,
  "children" | "onPointerDown" | "onPointerUp"
> {
  children?: React.ReactNode;
  icon?: React.ReactNode;
  confirmedLabel?: React.ReactNode;
  duration?: number;
  resetAfter?: number;
  onConfirm?: () => void;
  fillClassName?: string;
  doneTextClassName?: string;
}

export const HoldToConfirm = React.forwardRef<HTMLButtonElement, HoldToConfirmProps>(
  function HoldToConfirm(
    {
      children = "Hold to confirm",
      icon = <ShieldCheck className="size-4" />,
      confirmedLabel = "Confirmed",
      duration = 950,
      resetAfter = 1500,
      onConfirm,
      className,
      fillClassName,
      doneTextClassName,
      disabled,
      type = "button",
      style,
      onKeyDown,
      onKeyUp,
      onBlur,
      ...props
    },
    ref,
  ) {
    const progress = useMotionValue(0);
    const clipPath = useTransform(progress, (p) => `inset(0 ${(1 - p) * 100}% 0 0)`);
    const controls = React.useRef<AnimationPlaybackControls | null>(null);
    const resetTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const holdingRef = React.useRef(false);
    const [confirmed, setConfirmed] = React.useState(false);

    const label = (
      <>
        {icon}
        {children}
      </>
    );

    React.useEffect(
      () => () => {
        holdingRef.current = false;
        controls.current?.stop();
        if (resetTimer.current) clearTimeout(resetTimer.current);
      },
      [],
    );

    const start = () => {
      if (disabled || confirmed || holdingRef.current) return;
      holdingRef.current = true;
      controls.current?.stop();
      const remaining = Math.max(0.05, (1 - progress.get()) * duration);
      controls.current = animate(progress, 1, {
        duration: remaining / 1000,
        ease: "linear",
        onComplete: () => {
          if (!holdingRef.current) return;
          holdingRef.current = false;
          setConfirmed(true);
          onConfirm?.();
          resetTimer.current = setTimeout(() => {
            setConfirmed(false);
            controls.current = animate(progress, 0, DRAIN);
          }, resetAfter);
        },
      });
    };

    const cancel = () => {
      holdingRef.current = false;
      if (confirmed || progress.get() === 0) return;
      controls.current?.stop();
      controls.current = animate(progress, 0, DRAIN);
    };

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={disabled}
        aria-live="polite"
        animate={confirmed ? { scale: [1, 1.03, 1] } : { scale: 1 }}
        whileTap={confirmed ? undefined : { scale: 0.97 }}
        transition={{ type: "spring", stiffness: 500, damping: 24 }}
        style={{
          WebkitTouchCallout: "none",
          WebkitUserSelect: "none",
          ...style,
        }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") {
            return;
          }
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Some touch/synthetic environments disallow pointer capture
          }
          start();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => {
          onKeyUp?.(e);
          if (e.key === " " || e.key === "Enter") cancel();
        }}
        onBlur={(e) => {
          onBlur?.(e);
          cancel();
        }}
        className={cn(
          "relative isolate inline-flex h-10 cursor-pointer select-none items-center justify-center overflow-hidden rounded-full px-5 text-[12.5px] font-medium touch-none",
          "bg-[#F8F7FF] text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/55 dark:bg-white/[0.08] dark:text-white dark:ring-white/[0.14]",
          confirmed && ["bg-[#9381FF] text-white", fillClassName],
          "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-[#9381FF]",
          "disabled:pointer-events-none disabled:opacity-45",
          className,
        )}
        {...props}
      >
        <motion.span
          aria-hidden
          style={{ scaleX: progress, originX: 0 }}
          className={cn("absolute inset-0 -z-10 bg-[#9381FF]", fillClassName)}
        />
        <span aria-hidden className="invisible inline-flex items-center gap-2">
          {label}
        </span>
        <AnimatePresence initial={false}>
          {confirmed ? (
            <motion.span
              key="done"
              {...DONE}
              className={cn(
                "absolute inset-0 flex items-center justify-center gap-2 text-white",
                doneTextClassName,
              )}
            >
              <DrawnCheck />
              <Letters>{confirmedLabel}</Letters>
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              {...SWAP}
              className="absolute inset-0 flex items-center justify-center gap-2"
            >
              {label}
              <motion.span
                aria-hidden
                style={{ clipPath }}
                className={cn(
                  "absolute inset-0 flex items-center justify-center gap-2 text-white",
                  doneTextClassName,
                )}
              >
                {label}
              </motion.span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    );
  },
);
