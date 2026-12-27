"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useVelocity,
} from "motion/react";
import { Container } from "@/components/container";
import { Heading } from "@/components/heading";
import { ProfileCard } from "@/components/profile-card";
import { SwipeDismissModal } from "@/components/swipe-dismiss";
import { STUDENT_COUNCIL } from "@/lib/hostel-data";
import { playCue } from "@/lib/sound";
import { useDynamicDates } from "@/lib/use-dates";

const INITIAL_COUNT = 4;
const EASE = [0.22, 1, 0.36, 1];
const STIFFNESS = 380;
const DAMPING = 2 * Math.sqrt(STIFFNESS) * 0.92;
const BLUR_STRENGTH = 6;

const EXTRA_PANEL_VARIANTS = {
  closed: { opacity: 0, y: -6, filter: "blur(4px)" },
  open: { opacity: 1, y: 0, filter: "blur(0px)" },
};

function CouncilTile({ member, spanFull = false, tabIndex = 0, onSelect }) {
  return (
    <button
      type="button"
      tabIndex={tabIndex}
      onClick={() => onSelect(member)}
      className={`group flex cursor-pointer flex-col items-center justify-center bg-white px-4 py-6 text-center transition-colors duration-200 hover:bg-[#F8F7FF] focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9381FF] sm:px-6 sm:py-7 dark:bg-black dark:hover:bg-[#171717] dark:focus-visible:ring-white/40 ${
        spanFull ? "col-span-2" : ""
      }`}
    >
      <div className="inline-flex flex-col items-center gap-1.5 text-[#161513] transition-transform duration-200 group-hover:-translate-y-0.5 sm:flex-row sm:gap-2 dark:text-white">
        <span className="text-[#57544D] transition-colors duration-200 group-hover:text-[#9381FF] dark:text-[#A1A1A1] dark:group-hover:text-[#B8B8FF]">
          <RoleIcon roleTitle={member.role_title} />
        </span>
        <span className="text-[13px] font-semibold leading-snug tracking-[-0.015em] sm:text-[15px]">
          {member.role_title}
        </span>
      </div>

      <span className="mt-1.5 text-[12px] text-[#57544D] transition-colors duration-200 group-hover:text-[#161513] dark:text-[#A1A1A1] dark:group-hover:text-[#FAFAFA]">
        {member.person_name}
      </span>
    </button>
  );
}

function parseRoomAndRoll(shiftOrRoom = "", academicYear = "2026–27") {
  const [roomPart, rollPart] = shiftOrRoom.split("•").map((s) => s.trim());
  const cards = [];
  if (roomPart) cards.push({ label: "Room", value: roomPart.replace(/^Room\s+/i, "") });
  if (rollPart) cards.push({ label: "Roll No", value: rollPart });
  cards.push({ label: "Term", value: academicYear });
  return cards;
}

function RoleIcon({ roleTitle }) {
  const lower = roleTitle.toLowerCase();

  if (lower.includes("vice")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }

  if (lower.includes("president")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
      </svg>
    );
  }

  if (lower.includes("mess")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
        <path d="M7 2v20" />
        <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
      </svg>
    );
  }

  if (lower.includes("technical")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    );
  }

  if (lower.includes("cultural")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    );
  }

  if (lower.includes("sport")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>
    );
  }

  if (lower.includes("academic") || lower.includes("career")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    );
  }

  if (lower.includes("environment") || lower.includes("sustain")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </svg>
    );
  }

  if (lower.includes("social") || lower.includes("communication")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="m3 11 18-5v12L3 14v-3z" />
        <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0"
    >
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <path d="M9 12h6" />
      <path d="M9 16h4" />
    </svg>
  );
}

export function StudentCouncil({ members = STUDENT_COUNCIL }) {
  const reduced = !!useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `${uid}-council-blur`;

  const [expanded, setExpanded] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const { academicYear } = useDynamicDates();

  function openPerson(person) {
    playCue("open", { emphasis: "subtle" });
    setSelectedPerson(person);
  }

  function closePerson() {
    playCue("close", { emphasis: "subtle" });
    setSelectedPerson(null);
  }

  const innerRef = useRef(null);
  const panelRef = useRef(null);
  const blurNodeRef = useRef(null);
  const placedRef = useRef(false);

  const height = useMotionValue(0);
  const speed = useVelocity(height);

  // Match BlurAccordion: vertical SVG motion blur scaled by height velocity
  useMotionValueEvent(speed, "change", (v) => {
    const sd = !reduced ? Math.min(BLUR_STRENGTH, Math.abs(v) / 110) : 0;
    blurNodeRef.current?.setAttribute("stdDeviation", `0 ${sd.toFixed(2)}`);
    if (panelRef.current) {
      panelRef.current.style.filter = sd > 0.05 ? `url(#${filterId})` : "none";
    }
  });

  useLayoutEffect(() => {
    const target = expanded ? (innerRef.current?.offsetHeight ?? 0) : 0;
    if (!placedRef.current || reduced) {
      height.set(target);
      placedRef.current = true;
      return;
    }
    const controls = animate(height, target, {
      type: "spring",
      stiffness: STIFFNESS,
      damping: DAMPING,
      mass: 1,
    });
    return () => controls.stop();
  }, [expanded, reduced, height]);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (expanded && Math.abs(speed.get()) < 1) {
        height.set(el.offsetHeight);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded, height, speed]);

  useEffect(() => {
    if (!selectedPerson) return;
    function handleKeyDown(e) {
      if (e.key === "Escape") closePerson();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPerson]);

  const initialMembers = members.slice(0, INITIAL_COUNT);
  const extraMembers = members.slice(INITIAL_COUNT);
  const hasMore = extraMembers.length > 0;
  const isOddInitial = initialMembers.length % 2 === 1;
  const isOddExtra = extraMembers.length % 2 === 1;

  return (
    <section id="directory" className="py-12 sm:py-16">
      <Container>
        {/* Section Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading as="h2" size="section">
            Student Council
          </Heading>
          <span className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#57544D] dark:text-[#A1A1A1]">
            Academic Year {academicYear}
          </span>
        </div>

        {/* Tailwind-style Hairline Grid with subtle hatched side rails */}
        <div className="mt-6 border-y border-dashed border-[#161513]/[0.12] bg-[repeating-linear-gradient(-45deg,rgba(22,21,19,0.03)_0px,rgba(22,21,19,0.03)_1px,transparent_1px,transparent_8px)] px-2 sm:px-3 dark:border-white/[0.12] dark:bg-[repeating-linear-gradient(-45deg,rgba(255,255,255,0.035)_0px,rgba(255,255,255,0.035)_1px,transparent_1px,transparent_8px)]">
          <div className="border-x border-dashed border-[#161513]/[0.12] bg-white dark:border-white/[0.12] dark:bg-black">
            {/* Always-visible Top 4 Members */}
            <div className="grid grid-cols-2 gap-px bg-[#161513]/[0.08] dark:bg-white/[0.1]">
              {initialMembers.map((member, index) => (
                <CouncilTile
                  key={member.id}
                  member={member}
                  spanFull={isOddInitial && index === initialMembers.length - 1}
                  onSelect={openPerson}
                />
              ))}
            </div>

            {/* Expandable Remaining Members with BlurAccordion Spring + Velocity Blur */}
            {hasMore && (
              <motion.div
                initial={false}
                animate={expanded ? "open" : "closed"}
              >
                <svg aria-hidden="true" className="absolute size-0">
                  <filter id={filterId} x="-5%" y="-20%" width="110%" height="140%">
                    <feGaussianBlur ref={blurNodeRef} stdDeviation="0 0" />
                  </filter>
                </svg>

                <motion.div
                  ref={panelRef}
                  aria-hidden={!expanded}
                  style={{ height }}
                  className="overflow-hidden"
                >
                  <motion.div
                    ref={innerRef}
                    variants={EXTRA_PANEL_VARIANTS}
                    transition={{
                      duration: reduced ? 0 : 0.4,
                      ease: EASE,
                      delay: expanded && !reduced ? 0.06 : 0,
                    }}
                    className="border-t border-[#161513]/[0.08] dark:border-white/[0.1]"
                  >
                    <div className="grid grid-cols-2 gap-px bg-[#161513]/[0.08] dark:bg-white/[0.1]">
                      {extraMembers.map((member, index) => (
                        <CouncilTile
                          key={member.id}
                          member={member}
                          spanFull={
                            isOddExtra && index === extraMembers.length - 1
                          }
                          tabIndex={expanded ? 0 : -1}
                          onSelect={openPerson}
                        />
                      ))}
                    </div>
                  </motion.div>
                </motion.div>

                {/* Expand / Collapse Bar with BlurAccordion + / - icon */}
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() =>
                    setExpanded((prev) => {
                      playCue(prev ? "close" : "open", { emphasis: "subtle" });
                      return !prev;
                    })
                  }
                  className="group flex w-full cursor-pointer items-center justify-center gap-2 border-t border-dashed border-[#161513]/[0.12] bg-white px-4 py-3 text-[13px] font-medium text-[#57544D] transition-colors duration-200 hover:bg-[#F8F7FF] hover:text-[#161513] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9381FF] dark:border-white/[0.12] dark:bg-black dark:text-[#A1A1A1] dark:hover:bg-[#171717] dark:hover:text-white dark:focus-visible:ring-white/40"
                >
                  <span>
                    {expanded
                      ? "Show less"
                      : `More (${extraMembers.length})`}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`relative grid size-5 shrink-0 place-items-center rounded-full transition-colors duration-300 ${
                      expanded
                        ? "bg-[#161513] text-white dark:bg-white dark:text-black"
                        : "bg-[#161513]/[0.06] text-[#57544D] group-hover:bg-[#161513]/[0.12] group-hover:text-[#161513] dark:bg-white/10 dark:text-[#A1A1A1] dark:group-hover:text-white"
                    }`}
                  >
                    <span className="absolute h-[1.5px] w-2.5 rounded-full bg-current" />
                    <motion.span
                      className="absolute h-2.5 w-[1.5px] rounded-full bg-current"
                      variants={{
                        closed: { rotate: 0, scaleY: 1 },
                        open: { rotate: 90, scaleY: 0 },
                      }}
                      transition={{ duration: 0.35, ease: EASE }}
                    />
                  </span>
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </Container>

      {/* Student Council Member Modal using customized ProfileCard */}
      <AnimatePresence>
        {selectedPerson && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedPerson.person_name} profile`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closePerson}
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px] dark:bg-black/75"
            />

            <SwipeDismissModal
              onClose={closePerson}
              initial={reduced ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-w-full"
            >
              <ProfileCard
                name={selectedPerson.person_name}
                role={selectedPerson.role_title}
                location="J.C. Bose Hostel, DTU"
                avatar={selectedPerson.avatar ?? null}
                status={`Council ${academicYear}`}
                bio={`Official Student Council Representative (${selectedPerson.role_title}) at Sir J.C. Bose Hostel, DTU.`}
                skills={[
                  selectedPerson.role_title,
                  "JCB Hostel",
                  "DTU",
                  "Student Welfare",
                ]}
                infoCards={parseRoomAndRoll(
                  selectedPerson.shift_or_room,
                  academicYear,
                )}
                phoneNumber={selectedPerson.phone_number}
                onClose={closePerson}
                cover={["#9381FF", "#B8B8FF", "#F8F7FF"]}
              />
            </SwipeDismissModal>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
