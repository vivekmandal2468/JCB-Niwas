"use client";

import { Container } from "@/components/container";
import { OrbitCard } from "@/components/orbit-card";
import { STUDENT_COUNCIL, WHATSAPP_COMMUNITY_URL } from "@/lib/hostel-data";
import { useDynamicDates } from "@/lib/use-dates";

const COMMUNITY_MEMBERS = [
  ...STUDENT_COUNCIL.map((m) => ({
    name: m.person_name.replace(/^Mr\.\s+/i, ""),
    role: m.role_title,
  })),
  { name: "Sumit Kumar", role: "Morning Attendant" },
].slice(0, 6);

function CommunityMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <path d="M9.5 10.5c.3 1.5 1.9 3.1 3.4 3.4" />
    </svg>
  );
}

export function CommunityOrbit({ inviteUrl = WHATSAPP_COMMUNITY_URL }) {
  const { academicYear } = useDynamicDates();
  const hasInviteUrl = Boolean(inviteUrl && inviteUrl.trim().length > 0);

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <OrbitCard
          count={1024}
          label="hostelites"
          subtitle={`Official JCB Hostel WhatsApp Community (${academicYear}) for instant hostel notices, mess updates, and quick peer help.`}
          cta={
            hasInviteUrl
              ? "Join the Community"
              : "WhatsApp link coming soon"
          }
          href={hasInviteUrl ? inviteUrl : undefined}
          members={COMMUNITY_MEMBERS}
          logo={<CommunityMark />}
          joinEvery={3.2}
          className="w-full rounded-[16px] bg-[#F5F5F5] text-[#161513] shadow-none ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-[#171717] dark:text-white dark:ring-white/[0.1]"
        />
      </Container>
    </section>
  );
}
