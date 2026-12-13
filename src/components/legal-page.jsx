import Link from "next/link";
import { Container } from "@/components/container";
import { Heading } from "@/components/heading";

/**
 * Shared editorial layout for legal/policy pages (/privacy, /terms).
 */
export function LegalPage({ eyebrow, title, summary, updated, sections }) {
  return (
    <section className="flex flex-1 flex-col py-10 pb-32 sm:py-14 sm:pb-36">
      <Container className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#57544D] transition-colors hover:bg-[#161513]/[0.05] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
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
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to Home
          </Link>

          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
            {eyebrow}
          </span>
        </div>

        <div className="rounded-3xl bg-[#F5F5F5] p-6 ring-1 ring-inset ring-[#161513]/[0.08] sm:p-8 dark:bg-[#171717] dark:ring-white/[0.1]">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
            Last updated · {updated}
          </p>
          <Heading as="h1" size="section" className="mt-2">
            {title}
          </Heading>
          <p className="mt-2.5 text-[14px] leading-[1.6] text-[#57544D] dark:text-[#A1A1A1]">
            {summary}
          </p>

          <div className="mt-6 divide-y divide-dashed divide-[#161513]/[0.1] dark:divide-white/[0.1]">
            {sections.map((section) => (
              <div key={section.heading} className="py-4 first:pt-2 last:pb-0">
                <Heading as="h2" size="sub">
                  {section.heading}
                </Heading>
                <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#57544D] dark:text-[#A1A1A1]">
                  {section.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
