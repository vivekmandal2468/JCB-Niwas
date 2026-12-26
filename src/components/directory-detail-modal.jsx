"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SwipeDismissModal } from "@/components/swipe-dismiss";
import { notifyToast } from "@/lib/notify";
import { playCue } from "@/lib/sound";
import { useDynamicDates } from "@/lib/use-dates";

const EASE = [0.22, 1, 0.36, 1];
const POP = { type: "spring", stiffness: 460, damping: 26 };

const CATEGORY_LABEL = {
  ATTENDANT: "Hostel Staff",
  ADMINISTRATION: "Hostel Admin",
  MAINTENANCE: "Complaint Line",
};

function getInitials(name = "") {
  const cleaned = name.replace(/^(Mr\.|Ms\.|Mrs\.|Dr\.)\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Compact detail modal card styled to match StudentCouncil's ProfileCard theme
 * (warm aurora cover, overlapping initials badge, hairline metadata tiles, Call + Copy).
 */
export function DirectoryDetailModal({ person, onClose }) {
  const reduced = useReducedMotion();
  const { academicYear } = useDynamicDates();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!person) return;

    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [person, onClose]);

  async function handleCopy(phone) {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(true);
      playCue("success", { emphasis: "subtle" });
      notifyToast({
        kind: "success",
        title: "Phone number copied",
        description: phone,
        duration: 2500,
      });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission failures gracefully
    }
  }

  return (
    <AnimatePresence>
      {person && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="directory-modal-name"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px] dark:bg-black/75"
          />

          {/* Detail Card matching ProfileCard theme (slide left/right to remove) */}
          <SwipeDismissModal
            onClose={onClose}
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="relative z-10 w-[350px] max-w-full rounded-[24px] bg-white p-2 text-[#161513] ring-1 ring-inset ring-[#161513]/10 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_16px_40px_-18px_rgba(0,0,0,0.22)] dark:bg-[#171717] dark:text-white dark:ring-white/[0.12] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)]"
          >
            {/* Aurora Cover Header */}
            <div className="relative h-24 overflow-hidden rounded-[18px] bg-[#F8F7FF] dark:bg-black/70">
              <span
                aria-hidden="true"
                className="absolute -left-6 -top-10 size-44 rounded-full bg-[#9381FF]/45 blur-2xl dark:bg-[#9381FF]/30"
              />
              <span
                aria-hidden="true"
                className="absolute -right-6 -top-8 size-44 rounded-full bg-[#B8B8FF]/65 blur-2xl dark:bg-white/[0.12]"
              />

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="absolute left-3 top-3 z-20 grid size-7 cursor-pointer place-items-center rounded-full bg-white/75 text-[#161513] ring-1 ring-inset ring-[#161513]/10 backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] dark:bg-black/65 dark:text-white dark:ring-white/15 dark:hover:bg-black"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-3.5"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>

              {/* Status Pill */}
              <motion.span
                initial={reduced ? false : { opacity: 0, y: -6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...POP, delay: reduced ? 0 : 0.12 }}
                className="absolute right-3 top-3 inline-flex h-7 items-center gap-1.5 rounded-full bg-white/75 px-2.5 text-xs font-medium text-[#161513] backdrop-blur-md dark:bg-black/65 dark:text-white"
              >
                <span className="relative grid size-1.5 place-items-center">
                  {!reduced && (
                    <motion.span
                      className="absolute inset-0 rounded-full bg-[#16a36a]"
                      animate={{ scale: [1, 2.6], opacity: [0.6, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                    />
                  )}
                  <span className="relative size-1.5 rounded-full bg-[#16a36a]" />
                </span>
                {person.category === "STUDENT_COUNCIL"
                  ? `Council ${academicYear}`
                  : (CATEGORY_LABEL[person.category] ?? "Hostel Directory")}
              </motion.span>
            </div>

            <div className="px-4 pb-4">
              {/* Overlapping Initials Badge */}
              <div className="relative -mt-9 size-16 rounded-full bg-white p-1 dark:bg-[#171717]">
                <div className="grid size-full place-items-center rounded-full bg-[#B8B8FF]/45 text-base font-bold tracking-tight text-[#161513] ring-1 ring-inset ring-[#9381FF]/20 dark:bg-white/[0.14] dark:text-white dark:ring-white/15">
                  {getInitials(person.person_name)}
                </div>
              </div>

              {/* Name & Role */}
              <div className="mt-3">
                <h3
                  id="directory-modal-name"
                  className="truncate text-xl font-semibold tracking-tight text-[#161513] dark:text-white"
                >
                  {person.role_title}
                </h3>
                <p className="mt-0.5 text-sm text-[#57544D] dark:text-[#A1A1A1]">
                  {person.person_name} · J.C. Bose Hostel, DTU
                </p>
              </div>

              {/* Metadata Pills matching ProfileCard infoCards */}
              <div className="mt-4 flex gap-2">
                {person.shift_or_room && (
                  <div className="min-w-0 flex-1 rounded-2xl bg-[#242423]/[0.04] px-2.5 py-2.5 text-center dark:bg-white/[0.05]">
                    <p className="truncate font-mono text-[12px] font-semibold tracking-tight text-[#161513] dark:text-white">
                      {person.shift_or_room}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                      Schedule / Scope
                    </p>
                  </div>
                )}

                <div className="min-w-0 flex-1 rounded-2xl bg-[#242423]/[0.04] px-2.5 py-2.5 text-center dark:bg-white/[0.05]">
                  <p className="truncate font-mono text-[12px] font-semibold tracking-tight text-[#161513] dark:text-white">
                    {person.phone_number || "Office Only"}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                    Helpline
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-4 flex items-center gap-2">
                {person.phone_number ? (
                  <>
                    <a
                      href={`tel:${person.phone_number}`}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#161513] px-4 text-sm font-medium text-white transition-colors duration-200 hover:bg-[#242423] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] dark:bg-white dark:text-black dark:hover:bg-[#FAFAFA]/90"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-4"
                      >
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                      <span>Call {person.phone_number}</span>
                    </a>

                    <motion.button
                      type="button"
                      onClick={() => handleCopy(person.phone_number)}
                      whileTap={reduced ? undefined : { scale: 0.94 }}
                      className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#9381FF] px-4 text-sm font-semibold text-white ring-1 ring-inset ring-[#9381FF]/20 transition-colors hover:bg-[#826EF8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9381FF] dark:bg-white/[0.1] dark:font-medium dark:text-white dark:ring-white/[0.12] dark:hover:bg-white/[0.16]"
                    >
                      {copied ? "Copied" : "Copy"}
                    </motion.button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-[#F8F7FF] px-4 text-sm font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 transition-colors hover:bg-[#B8B8FF]/25 dark:bg-white/[0.08] dark:text-[#FAFAFA] dark:ring-white/[0.1]"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </SwipeDismissModal>
        </div>
      )}
    </AnimatePresence>
  );
}
