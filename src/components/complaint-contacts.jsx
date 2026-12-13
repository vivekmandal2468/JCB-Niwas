"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useVelocity,
} from "motion/react";
import { Container } from "@/components/container";
import { Heading } from "@/components/heading";
import { ComplaintContactCard } from "@/components/complaint-contact-card";
import { DirectoryDetailModal } from "@/components/directory-detail-modal";
import { MAINTENANCE_CONTACTS } from "@/lib/hostel-data";
import { playCue } from "@/lib/sound";

const INITIAL_COUNT = 4;
const EASE = [0.22, 1, 0.36, 1];
const STIFFNESS = 380;
const DAMPING = 2 * Math.sqrt(STIFFNESS) * 0.92;
const BLUR_STRENGTH = 6;

const EXTRA_PANEL_VARIANTS = {
  closed: { opacity: 0, y: -6, filter: "blur(4px)" },
  open: { opacity: 1, y: 0, filter: "blur(0px)" },
};

export function ComplaintContacts({ contacts = MAINTENANCE_CONTACTS }) {
  const reduced = !!useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `${uid}-contacts-blur`;

  const [expanded, setExpanded] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);

  function openContact(contact) {
    playCue("open", { emphasis: "subtle" });
    setSelectedContact(contact);
  }

  function closeContact() {
    playCue("close", { emphasis: "subtle" });
    setSelectedContact(null);
  }

  const innerRef = useRef(null);
  const panelRef = useRef(null);
  const blurNodeRef = useRef(null);
  const placedRef = useRef(false);

  const height = useMotionValue(0);
  const speed = useVelocity(height);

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

  const initialContacts = contacts.slice(0, INITIAL_COUNT);
  const extraContacts = contacts.slice(INITIAL_COUNT);
  const hasMore = extraContacts.length > 0;
  const isOddInitial = initialContacts.length % 2 === 1;
  const isOddExtra = extraContacts.length % 2 === 1;

  return (
    <section className="py-14 sm:py-20">
      <Container>
        {/* Section Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading as="h2" size="section">
            Complaint Contacts
          </Heading>
          <span className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#57544D] dark:text-[#A1A1A1]">
            Maintenance &amp; Helplines
          </span>
        </div>

        {/* Tailwind-style Hairline Grid matching Student Council */}
        <div className="mt-6 border-y border-dashed border-[#161513]/[0.12] bg-[repeating-linear-gradient(-45deg,rgba(22,21,19,0.03)_0px,rgba(22,21,19,0.03)_1px,transparent_1px,transparent_8px)] px-2 sm:px-3 dark:border-white/[0.12] dark:bg-[repeating-linear-gradient(-45deg,rgba(255,255,255,0.035)_0px,rgba(255,255,255,0.035)_1px,transparent_1px,transparent_8px)]">
          <div className="border-x border-dashed border-[#161513]/[0.12] bg-white dark:border-white/[0.12] dark:bg-black">
            {/* Always-visible Top 4 Contacts */}
            <div className="grid grid-cols-2 gap-px bg-[#161513]/[0.08] dark:bg-white/[0.1]">
              {initialContacts.map((contact, index) => (
                <ComplaintContactCard
                  key={contact.id}
                  contact={contact}
                  spanFull={isOddInitial && index === initialContacts.length - 1}
                  onSelect={openContact}
                />
              ))}
            </div>

            {/* Expandable Remaining Contacts with BlurAccordion Spring + Velocity Blur */}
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
                      {extraContacts.map((contact, index) => (
                        <ComplaintContactCard
                          key={contact.id}
                          contact={contact}
                          spanFull={
                            isOddExtra && index === extraContacts.length - 1
                          }
                          tabIndex={expanded ? 0 : -1}
                          onSelect={openContact}
                        />
                      ))}
                    </div>
                  </motion.div>
                </motion.div>

                {/* Expand / Collapse Bar */}
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() =>
                    setExpanded((prev) => {
                      playCue(prev ? "close" : "open", { emphasis: "subtle" });
                      return !prev;
                    })
                  }
                  className="group flex w-full cursor-pointer items-center justify-center gap-2 border-t border-dashed border-[#161513]/[0.12] bg-white px-4 py-3 text-[13px] font-medium text-[#57544D] transition-colors duration-200 hover:bg-[#F5F5F5] hover:text-[#161513] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#161513] dark:border-white/[0.12] dark:bg-black dark:text-[#A1A1A1] dark:hover:bg-[#171717] dark:hover:text-white dark:focus-visible:ring-white/40"
                >
                  <span>
                    {expanded ? "Show less" : `More (${extraContacts.length})`}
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

      <DirectoryDetailModal
        person={selectedContact}
        onClose={closeContact}
      />
    </section>
  );
}
