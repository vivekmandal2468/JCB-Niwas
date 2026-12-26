"use client";

import { useRef } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";

// Matches Motion Brew ToastStack spring & fling physics
const SWIPE_THRESHOLD = 90;
const POP_BACK = { type: "spring", stiffness: 520, damping: 30 };

function isInteractiveInput(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, option, [contenteditable="true"], [role="slider"]',
    ),
  );
}

/**
 * Horizontal slide-to-dismiss card matching Motion Brew ToastStack's drag,
 * tilt, progressive fade, and spring fling-off physics.
 */
export function SwipeDismissCard({
  onDismiss,
  disabled = false,
  className = "",
  children,
  ...rest
}) {
  const reduced = !!useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-7, 7]);
  const fade = useTransform(
    x,
    [-240, -SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD, 240],
    [0, 0.65, 1, 0.65, 0],
  );
  const draggedRef = useRef(false);

  const fling = (dir) => {
    void animate(
      x,
      dir * 460,
      reduced
        ? { duration: 0 }
        : { type: "spring", stiffness: 260, damping: 30, velocity: dir * 900 },
    ).then(() => {
      onDismiss?.();
    });
  };

  return (
    <motion.div
      drag={disabled ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      dragSnapToOrigin={false}
      onDragStart={() => {
        draggedRef.current = true;
      }}
      onDragEnd={(_, info) => {
        const far =
          Math.abs(info.offset.x) > SWIPE_THRESHOLD ||
          Math.abs(info.velocity.x) > 600;
        if (far) {
          fling(Math.sign(info.offset.x || info.velocity.x) || 1);
        } else {
          void animate(x, 0, reduced ? { duration: 0 } : POP_BACK);
          window.setTimeout(() => {
            draggedRef.current = false;
          }, 80);
        }
      }}
      onClickCapture={(e) => {
        if (draggedRef.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={reduced ? { x, opacity: fade } : { x, rotate, opacity: fade }}
      className={`${disabled ? "" : "touch-pan-y cursor-grab active:cursor-grabbing"} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * Non-destructive horizontal swipe-and-snap-back card for Profile Archive:
 * nudges sideways with Motion Brew tilt & springs cleanly back while firing
 * `onSwipe` (used to toggle Read / Unread without deleting items from archive).
 */
export function SwipeActionCard({
  onSwipe,
  disabled = false,
  className = "",
  children,
  ...rest
}) {
  const reduced = !!useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-160, 160], [-5, 5]);
  const draggedRef = useRef(false);

  return (
    <motion.div
      drag={disabled ? false : "x"}
      dragConstraints={{ left: -90, right: 90 }}
      dragElastic={0.45}
      dragSnapToOrigin={false}
      onDragStart={() => {
        draggedRef.current = true;
      }}
      onDragEnd={(_, info) => {
        const triggered =
          Math.abs(info.offset.x) > 58 || Math.abs(info.velocity.x) > 480;
        if (triggered) {
          onSwipe?.();
        }
        void animate(x, 0, reduced ? { duration: 0 } : POP_BACK);
        window.setTimeout(() => {
          draggedRef.current = false;
        }, 90);
      }}
      onClickCapture={(e) => {
        if (draggedRef.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={reduced ? { x } : { x, rotate }}
      className={`${disabled ? "" : "touch-pan-y cursor-grab active:cursor-grabbing"} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * Slide-to-close modal card with Motion Brew ToastStack physics.
 * - axis="x": horizontal swipe left/right with gentle tilt + fling (default for cards/view modals)
 * - axis="y": downward sheet swipe + fling (for modals containing text inputs or horizontal sliders)
 */
export function SwipeDismissModal({
  onClose,
  disabled = false,
  axis = "x",
  showHandle = false,
  className = "",
  children,
  onClick,
  ...rest
}) {
  const reduced = !!useReducedMotion();
  const isVertical = axis === "y";

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotate = useTransform(x, [-220, 220], [-6, 6]);
  const fadeX = useTransform(
    x,
    [-260, -SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD, 260],
    [0, 0.72, 1, 0.72, 0],
  );
  const fadeY = useTransform(y, [0, 140, 280], [1, 0.75, 0]);

  const fling = (dir) => {
    const val = isVertical ? y : x;
    const distance = isVertical ? 460 : dir * 460;
    const velocity = isVertical ? 900 : dir * 900;
    void animate(
      val,
      distance,
      reduced
        ? { duration: 0 }
        : { type: "spring", stiffness: 260, damping: 30, velocity },
    ).then(() => {
      onClose?.();
    });
  };

  return (
    <motion.div
      drag={disabled ? false : axis}
      dragConstraints={isVertical ? { top: 0, bottom: 0 } : { left: 0, right: 0 }}
      dragElastic={isVertical ? { top: 0.1, bottom: 0.85 } : 0.9}
      dragSnapToOrigin={false}
      onPointerDownCapture={(e) => {
        if (isInteractiveInput(e.target)) {
          e.stopPropagation();
        }
      }}
      onDragEnd={(_, info) => {
        if (isVertical) {
          const far = info.offset.y > SWIPE_THRESHOLD || info.velocity.y > 550;
          if (far) {
            fling(1);
          } else {
            void animate(y, 0, reduced ? { duration: 0 } : POP_BACK);
          }
          return;
        }
        const far =
          Math.abs(info.offset.x) > SWIPE_THRESHOLD ||
          Math.abs(info.velocity.x) > 600;
        if (far) {
          fling(Math.sign(info.offset.x || info.velocity.x) || 1);
        } else {
          void animate(x, 0, reduced ? { duration: 0 } : POP_BACK);
        }
      }}
      onClick={onClick}
      style={
        isVertical
          ? { y, opacity: fadeY }
          : reduced
            ? { x, opacity: fadeX }
            : { x, rotate, opacity: fadeX }
      }
      className={`${
        disabled
          ? ""
          : isVertical
            ? "touch-pan-x"
            : "touch-pan-y cursor-grab active:cursor-grabbing"
      } ${className}`}
      {...rest}
    >
      {showHandle && (
        <div
          aria-hidden="true"
          className="mx-auto mb-2.5 h-1 w-9 shrink-0 cursor-grab rounded-full bg-[#161513]/15 active:cursor-grabbing dark:bg-white/20"
        />
      )}
      {children}
    </motion.div>
  );
}
