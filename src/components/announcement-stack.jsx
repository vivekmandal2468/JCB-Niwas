"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Megaphone } from "lucide-react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  formatRelativeTime,
  getAnnouncementAlertId,
  NoticeDetailModal,
  useHostelNotifications,
} from "@/components/hostel-alerts-layer";

const VISIBLE = 4;
const THROW_REACH = 72;
const THROW_SPRING = { type: "spring", stiffness: 260, damping: 28 };
const SETTLE_SPRING = { type: "spring", stiffness: 320, damping: 28, mass: 0.9 };

const ROLE_LABELS = {
  super_admin: "Super Admin",
  admin: "Hostel Staff",
  student: "Resident",
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JH";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function NoticeGhost() {
  const bar = "rounded-full bg-[#242423]/[0.06] dark:bg-white/[0.08]";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex h-full flex-col justify-between p-5 sm:p-6"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className={`h-5 w-28 ${bar}`} />
          <span className={`h-3.5 w-14 ${bar}`} />
        </div>
        <div className="mt-4 space-y-2.5">
          <span className={`block h-4 w-3/4 ${bar}`} />
          <span className={`block h-3 w-full ${bar}`} />
          <span className={`block h-3 w-[86%] ${bar}`} />
        </div>
      </div>
      <div className="flex items-center gap-3 pt-4">
        <span className={`size-9 shrink-0 ${bar}`} />
        <div className="space-y-1.5">
          <span className={`block h-3 w-24 ${bar}`} />
          <span className={`block h-2.5 w-16 ${bar}`} />
        </div>
      </div>
    </div>
  );
}

function FrontNoticeContent({ announcement, animateArrival, still }) {
  const isUrgent = announcement.priority === "urgent";
  const words = String(announcement.body || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const wordCap = 24;
  const isLong = words.length > 22 || String(announcement.body || "").length > 140;
  const authorName = announcement.author?.full_name || "Hostel Office";
  const authorRole = ROLE_LABELS[announcement.author?.role] ?? "Official Notice";

  return (
    <div className="flex h-full cursor-pointer flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <motion.span
            initial={
              animateArrival && !still
                ? { opacity: 0, x: -10, filter: "blur(4px)" }
                : false
            }
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            transition={{ duration: still ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] ${
              isUrgent
                ? "bg-[#E5484D]/12 text-[#B4232C] dark:bg-[#E5484D]/22 dark:text-[#ff9da0]"
                : "bg-[#9381FF]/14 text-[#5b47d6] dark:bg-[#9381FF]/24 dark:text-[#B8B8FF]"
            }`}
          >
            <Megaphone className="size-3" />
            {isUrgent ? "Urgent Notice" : "Official Notice"}
          </motion.span>

          <span className="font-mono text-[10.5px] text-[#57544D] dark:text-[#A1A1A1]">
            {formatRelativeTime(announcement.updated_at || announcement.created_at)}
          </span>
        </div>

        <motion.h2
          initial={
            animateArrival && !still
              ? { opacity: 0, y: 6, filter: "blur(4px)" }
              : false
          }
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{
            duration: still ? 0 : 0.36,
            delay: still ? 0 : 0.05,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-3 line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.02em] text-[#161513] sm:text-[18px] dark:text-white"
        >
          {announcement.title}
        </motion.h2>

        <p className="mt-1.5 line-clamp-4 text-[13.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
          {words.map((word, idx) => (
            <motion.span
              key={`${announcement.id}-w-${idx}`}
              initial={
                animateArrival && !still && idx < wordCap
                  ? { opacity: 0, y: 4, filter: "blur(3px)" }
                  : false
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: still ? 0 : 0.28,
                delay: still || idx >= wordCap ? 0 : 0.08 + idx * 0.014,
                ease: "easeOut",
              }}
              className="inline-block"
            >
              {word}&nbsp;
            </motion.span>
          ))}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 pt-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <motion.span
            initial={
              animateArrival && !still ? { scale: 0.6, opacity: 0 } : false
            }
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 420,
              damping: 22,
              delay: still ? 0 : 0.14,
            }}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-[#9381FF]/15 font-mono text-[11px] font-semibold text-[#5b47d6] ring-1 ring-inset ring-[#9381FF]/30 dark:bg-[#9381FF]/25 dark:text-[#B8B8FF] dark:ring-[#9381FF]/40"
          >
            {getInitials(authorName)}
          </motion.span>
          <motion.div
            initial={
              animateArrival && !still
                ? { opacity: 0, y: 6, filter: "blur(3px)" }
                : false
            }
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{
              duration: still ? 0 : 0.35,
              delay: still ? 0 : 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="min-w-0"
          >
            <p className="truncate text-[13px] font-semibold leading-tight text-[#161513] dark:text-white">
              {authorName}
            </p>
            <p className="truncate font-mono text-[10.5px] text-[#57544D] dark:text-[#A1A1A1]">
              {authorRole}
            </p>
          </motion.div>
        </div>

        <span className="shrink-0 font-mono text-[10px] text-[#57544D]/75 dark:text-[#A1A1A1]/75">
          {isLong ? "Tap to read · Swipe →" : "Tap to view · Swipe →"}
        </span>
      </div>
    </div>
  );
}

/**
 * Staggered swipe-through deck for Official Hostel Announcements on /feed.
 * Swiping a card removes it from the feed deck and keeps it saved under
 * Notifications -> Notices (in both /feed Bell and /profile Notifications).
 * Once all notices are swiped, the deck disappears cleanly.
 */
export function AnnouncementStack({ announcements = [], className = "" }) {
  const still = !!useReducedMotion();
  const { stackSeenIds, markNoticeSeenOnStack, markRead } = useHostelNotifications();
  const [detailNotice, setDetailNotice] = useState(null);

  const remaining = useMemo(
    () =>
      announcements.filter(
        (ann) => !stackSeenIds.includes(getAnnouncementAlertId(ann)),
      ),
    [announcements, stackSeenIds],
  );

  const n = remaining.length;
  const [dealt, setDealt] = useState(still);
  const [swapCount, setSwapCount] = useState(0);

  const busyRef = useRef(false);
  const draggingRef = useRef(null);

  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const dragRot = useMotionValue(0);
  const dragOpacity = useTransform(
    dragX,
    [-280, -90, 0, 90, 280],
    [0, 0.86, 1, 0.86, 0],
  );
  const tiltX = useSpring(0, { stiffness: 260, damping: 24 });
  const tiltY = useSpring(0, { stiffness: 260, damping: 24 });

  useEffect(() => {
    if (still || dealt) return undefined;
    const t = window.setTimeout(() => setDealt(true), 520);
    return () => window.clearTimeout(t);
  }, [still, dealt]);

  const dismissFront = useCallback(
    (dir = "right") => {
      if (busyRef.current || n === 0) return;
      const frontAnn = remaining[0];
      if (!frontAnn) return;

      busyRef.current = true;
      const targets = {
        left: { x: -340, y: -12, r: -12 },
        right: { x: 340, y: -12, r: 12 },
        up: { x: 10, y: -240, r: 4 },
        down: { x: -10, y: 240, r: -4 },
      }[dir];

      Promise.all([
        animate(dragX, targets.x, still ? { duration: 0 } : THROW_SPRING),
        animate(dragY, targets.y, still ? { duration: 0 } : THROW_SPRING),
        animate(dragRot, targets.r, still ? { duration: 0 } : THROW_SPRING),
      ]).then(() => {
        markNoticeSeenOnStack(getAnnouncementAlertId(frontAnn));
        setSwapCount((c) => c + 1);
        dragX.set(0);
        dragY.set(0);
        dragRot.set(0);
        tiltX.set(0);
        tiltY.set(0);
        busyRef.current = false;
      });
    },
    [
      n,
      remaining,
      dragX,
      dragY,
      dragRot,
      tiltX,
      tiltY,
      still,
      markNoticeSeenOnStack,
    ],
  );

  function settleFront() {
    void animate(dragX, 0, still ? { duration: 0 } : SETTLE_SPRING);
    void animate(dragY, 0, still ? { duration: 0 } : SETTLE_SPRING);
    void animate(dragRot, 0, still ? { duration: 0 } : SETTLE_SPRING);
    tiltX.set(0);
    tiltY.set(0);
  }

  function handlePointerDown(e) {
    if (busyRef.current || e.button !== 0) return;
    draggingRef.current = {
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      vx: 0,
      vy: 0,
      touch: e.pointerType !== "mouse",
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e) {
    const g = draggingRef.current;
    if (!g) {
      if (still || busyRef.current || e.pointerType !== "mouse") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      tiltY.set((px - 0.5) * 7);
      tiltX.set(-(py - 0.5) * 7);
      return;
    }

    const dx = e.clientX - g.x;
    const dy = g.touch ? 0 : e.clientY - g.y;
    const dt = Math.max(1, performance.now() - g.t);
    g.vx = (dx / dt) * 16;
    g.vy = (dy / dt) * 16;

    dragX.set(dx);
    dragY.set(dy);
    dragRot.set(dx * 0.045);
    tiltY.set(dx * 0.04);
    tiltX.set(-dy * 0.04);
  }

  function handlePointerUp(e) {
    const g = draggingRef.current;
    draggingRef.current = null;
    if (!g) return;

    const dx = e.clientX - g.x;
    const rawDy = e.clientY - g.y;
    const dy = g.touch ? 0 : rawDy;
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const reach = g.touch ? THROW_REACH * 0.65 : THROW_REACH;
    const flick = g.touch ? 7 : 11;

    const far = horizontal
      ? Math.abs(dx) > reach || Math.abs(g.vx) > flick
      : Math.abs(dy) > reach * 0.8 || Math.abs(g.vy) > flick;

    if (far) {
      dismissFront(
        horizontal ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down",
      );
      return;
    }

    settleFront();
    if (Math.hypot(dx, rawDy) < 8 && remaining[0]) {
      markRead(getAnnouncementAlertId(remaining[0]));
      setDetailNotice(remaining[0]);
    }
  }

  function handlePointerCancel() {
    if (!draggingRef.current) return;
    draggingRef.current = null;
    settleFront();
  }

  function handlePointerLeave() {
    if (draggingRef.current || busyRef.current) return;
    tiltX.set(0);
    tiltY.set(0);
  }

  const visibleCards = remaining.slice(0, VISIBLE);
  const stackHeadroom = Math.max(0, (visibleCards.length - 1) * 15);

  return (
    <>
      <AnimatePresence>
        {n > 0 && (
          <motion.div
          key="feed-announcement-stack"
          initial={still ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={
            still
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  height: 0,
                  marginBottom: 0,
                  overflow: "hidden",
                  transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                }
          }
          role="region"
          aria-roledescription="card stack"
          aria-label="Official Hostel Notices"
          className={`select-none ${className}`}
        >
          {/* Stack Header */}
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#9381FF] dark:text-[#B8B8FF]">
              <Megaphone className="size-3.5" />
              Official Notices ({n} left)
            </span>

            <button
              type="button"
              onClick={() =>
                markNoticeSeenOnStack(
                  remaining.map((ann) => getAnnouncementAlertId(ann)),
                )
              }
              className="cursor-pointer font-mono text-[10.5px] font-medium text-[#57544D] hover:text-[#9381FF] dark:text-[#A1A1A1] dark:hover:text-[#B8B8FF]"
            >
              Clear all
            </button>
          </div>

          {/* Layered Staggered Deck */}
          <div
            tabIndex={0}
            onKeyDown={(e) => {
              const dir = {
                ArrowLeft: "left",
                ArrowRight: "right",
                ArrowUp: "up",
                ArrowDown: "down",
              }[e.key];
              if (!dir) return;
              e.preventDefault();
              dismissFront(dir);
            }}
            style={{
              paddingTop: stackHeadroom,
              perspective: 1100,
            }}
            className="relative w-full outline-none focus-visible:ring-2 focus-visible:ring-[#9381FF] focus-visible:ring-offset-4"
          >
            <div
              className="relative h-[228px] w-full cursor-grab touch-pan-y active:cursor-grabbing sm:h-[236px]"
              style={{ transformStyle: "preserve-3d" }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onPointerLeave={handlePointerLeave}
            >
              {visibleCards.map((ann, depth) => {
                const isFront = depth === 0;
                const zIndex = 100 - depth;
                const dealDelay =
                  !dealt && !still
                    ? Math.max(0, (visibleCards.length - 1 - depth) * 0.11)
                    : 0;

                return (
                  <motion.div
                    key={ann.id}
                    aria-hidden={!isFront}
                    initial={
                      still
                        ? false
                        : {
                            opacity: 0,
                            y: -depth * 15 + 42,
                            scale: (1 - depth * 0.045) * 0.94,
                            rotate: depth % 2 ? 1.5 : -1.5,
                          }
                    }
                    animate={{
                      opacity: 1,
                      y: -depth * 15,
                      scale: 1 - depth * 0.045,
                      rotate: 0,
                    }}
                    transition={{
                      duration: still ? 0 : dealt ? 0.42 : 0.65,
                      delay: dealDelay,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      zIndex,
                      transformOrigin: "50% 0%",
                    }}
                    className="pointer-events-none absolute inset-0"
                  >
                    <motion.div
                      style={
                        isFront
                          ? {
                              x: dragX,
                              y: dragY,
                              rotate: dragRot,
                              rotateX: tiltX,
                              rotateY: tiltY,
                              opacity: dragOpacity,
                            }
                          : undefined
                      }
                      className={`pointer-events-auto h-full w-full overflow-hidden rounded-[24px] bg-white will-change-transform dark:bg-[#171717] ${
                        isFront
                          ? "ring-1 ring-[#B8B8FF]/65 shadow-[0_1px_2px_rgba(22,21,19,0.05),0_16px_40px_-14px_rgba(147,129,255,0.3),0_6px_18px_-8px_rgba(22,21,19,0.12)] dark:ring-[#9381FF]/35 dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.92),0_10px_28px_-14px_rgba(147,129,255,0.24),inset_0_1px_0_rgba(255,255,255,0.06)]"
                          : "ring-1 ring-[#161513]/[0.07] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_24px_-14px_rgba(22,21,19,0.14)] dark:ring-white/[0.08] dark:shadow-[0_14px_30px_-14px_rgba(0,0,0,0.8)]"
                      }`}
                    >
                      {isFront ? (
                        <FrontNoticeContent
                          key={`${ann.id}-${swapCount}`}
                          announcement={ann}
                          animateArrival={swapCount > 0}
                          still={still}
                        />
                      ) : (
                        <NoticeGhost />
                      )}
                    </motion.div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
        )}
      </AnimatePresence>

      <NoticeDetailModal
        notice={detailNotice}
        onClose={() => setDetailNotice(null)}
        showMarkCleared
        onMarkCleared={() => {
          if (!detailNotice) return;
          const id = getAnnouncementAlertId(detailNotice);
          setDetailNotice(null);
          if (remaining[0] && getAnnouncementAlertId(remaining[0]) === id) {
            dismissFront("right");
          } else {
            markNoticeSeenOnStack(id);
          }
        }}
      />
    </>
  );
}
