"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/container";
import { Heading } from "@/components/heading";
import { SwipeDismissModal } from "@/components/swipe-dismiss";
import { TeamMemberCard } from "@/components/team-member-card";
import { HOSTEL_STAFF } from "@/lib/hostel-data";
import { playCue } from "@/lib/sound";

const EASE = [0.22, 1, 0.36, 1];

function StaffIcon({ person }) {
  const roleLower = person.role_title.toLowerCase();

  if (person.category === "ADMINISTRATION" || roleLower.includes("warden")) {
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
      </svg>
    );
  }

  if (roleLower.includes("night")) {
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
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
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
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function StaffTile({ person, spanFull = false, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(person)}
      className={`group flex cursor-pointer flex-col items-center justify-center bg-white px-4 py-6 text-center transition-colors duration-200 hover:bg-[#F8F7FF] focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9381FF] sm:px-6 sm:py-7 dark:bg-black dark:hover:bg-[#171717] dark:focus-visible:ring-white/40 ${
        spanFull ? "col-span-2" : ""
      }`}
    >
      <div className="inline-flex flex-col items-center gap-1.5 text-[#161513] transition-transform duration-200 group-hover:-translate-y-0.5 sm:flex-row sm:gap-2 dark:text-white">
        <span className="text-[#57544D] transition-colors duration-200 group-hover:text-[#9381FF] dark:text-[#A1A1A1] dark:group-hover:text-[#B8B8FF]">
          <StaffIcon person={person} />
        </span>
        <span className="text-[13px] font-semibold leading-snug tracking-[-0.015em] sm:text-[15px]">
          {person.role_title}
        </span>
      </div>

      <span className="mt-1.5 text-[12px] text-[#57544D] transition-colors duration-200 group-hover:text-[#161513] dark:text-[#A1A1A1] dark:group-hover:text-[#FAFAFA]">
        {person.person_name}
      </span>
    </button>
  );
}

export function HostelStaff({ staff = HOSTEL_STAFF }) {
  const reduced = !!useReducedMotion();
  const [selectedPerson, setSelectedPerson] = useState(null);

  function openPerson(person) {
    playCue("open", { emphasis: "subtle" });
    setSelectedPerson(person);
  }

  function closePerson() {
    playCue("close", { emphasis: "subtle" });
    setSelectedPerson(null);
  }

  useEffect(() => {
    if (!selectedPerson) return;
    function handleKeyDown(e) {
      if (e.key === "Escape") closePerson();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPerson]);

  const attendants = staff.filter((p) => p.category !== "ADMINISTRATION");
  const admins = staff.filter((p) => p.category === "ADMINISTRATION");
  const orderedStaff = [...attendants, ...admins];
  const isOdd = orderedStaff.length % 2 === 1;

  return (
    <section className="py-12 sm:py-16">
      <Container>
        {/* Section Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading as="h2" size="section">
            Hostel Staff
          </Heading>
          <span className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#57544D] dark:text-[#A1A1A1]">
            Attendants &amp; Warden
          </span>
        </div>

        {/* Tailwind-style Hairline Grid matching Student Council & Complaint Contacts */}
        <div className="mt-6 border-y border-dashed border-[#161513]/[0.12] bg-[repeating-linear-gradient(-45deg,rgba(22,21,19,0.03)_0px,rgba(22,21,19,0.03)_1px,transparent_1px,transparent_8px)] px-2 sm:px-3 dark:border-white/[0.12] dark:bg-[repeating-linear-gradient(-45deg,rgba(255,255,255,0.035)_0px,rgba(255,255,255,0.035)_1px,transparent_1px,transparent_8px)]">
          <div className="border-x border-dashed border-[#161513]/[0.12] bg-white dark:border-white/[0.12] dark:bg-black">
            <div className="grid grid-cols-2 gap-px bg-[#161513]/[0.08] dark:bg-white/[0.1]">
              {orderedStaff.map((person, index) => (
                <StaffTile
                  key={person.id}
                  person={person}
                  spanFull={isOdd && index === orderedStaff.length - 1}
                  onSelect={openPerson}
                />
              ))}
            </div>
          </div>
        </div>
      </Container>

      {/* Hostel Staff & Warden Modal using customized TeamMemberCard */}
      <AnimatePresence>
        {selectedPerson && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedPerson.person_name} details`}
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
              transition={{ duration: 0.22, ease: EASE }}
              className="relative z-10 max-w-full"
            >
              <TeamMemberCard
                name={selectedPerson.person_name}
                role={selectedPerson.role_title}
                photo={selectedPerson.avatar ?? null}
                location="J.C. Bose Hostel, DTU"
                timeZone="Asia/Kolkata"
                badgeLabel={
                  selectedPerson.category === "ADMINISTRATION"
                    ? "Hostel Administration"
                    : "Hostel Staff · JCB"
                }
                detailLabel={
                  selectedPerson.category === "ADMINISTRATION"
                    ? "Office"
                    : "Shift Timing"
                }
                roomAndRoll={selectedPerson.shift_or_room}
                phoneNumber={selectedPerson.phone_number}
                hideConnect={!selectedPerson.phone_number}
                bio={
                  selectedPerson.category === "ADMINISTRATION"
                    ? "Hostel Warden overseeing Sir Jagdish Chandra Bose Hostel administration and escalated repairs."
                    : "Hostel attendant supporting day-to-day resident assistance and maintenance coordination."
                }
                alwaysOpen
                onClose={closePerson}
                pixelColor="#9381FF"
              />
            </SwipeDismissModal>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
