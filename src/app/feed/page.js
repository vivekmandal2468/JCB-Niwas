import Link from "next/link";
import { Container } from "@/components/container";
import { DevelopedByCard } from "@/components/developed-by-card";
import { Heading } from "@/components/heading";
import { OG_IMAGE } from "@/lib/site";

export const metadata = {
  title: "Feed · JCB Niwas",
  description:
    "JCB Hostel Problem Feed is arriving in the next update.",
  alternates: { canonical: "/feed" },
  openGraph: {
    title: "Feed · JCB Niwas",
    description: "JCB Hostel Problem Feed is arriving in the next update.",
    url: "/feed",
    images: [OG_IMAGE],
  },
};

export default function FeedPage() {
  return (
    <section className="flex flex-1 flex-col justify-center py-12 pb-32 sm:py-16 sm:pb-36">
      <Container className="flex flex-col items-center">
        <div className="mb-6 flex w-full max-w-[400px] items-center justify-between">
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
            Problem Feed
          </span>
        </div>

        <div className="w-full max-w-[400px] rounded-3xl bg-[#F5F5F5] p-6 text-center ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#161513] ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-black/60 dark:text-[#FAFAFA] dark:ring-white/[0.1]">
            <span className="size-1.5 rounded-full bg-[#E5484D] dark:bg-[#C084FC]" />
            Next Update
          </span>

          <Heading as="h1" size="section" className="mt-4">
            Coming in the next update
          </Heading>

          <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
            The Hostel Problem Feed is not live yet. Photo issue reporting,
            live repair timers, and resolution verification will launch here in
            the next update.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link
              href="/#directory"
              className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#161513] px-5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
            >
              View Hostel Contacts
            </Link>
            <Link
              href="/profile"
              className="inline-flex h-10 w-full items-center justify-center rounded-full bg-white px-5 text-[13px] font-medium text-[#161513] ring-1 ring-inset ring-[#161513]/[0.08] transition-colors hover:bg-[#161513]/[0.04] dark:bg-black/60 dark:text-white dark:ring-white/[0.1] dark:hover:bg-white/[0.08]"
            >
              Open Profile
            </Link>
          </div>
        </div>

        {/* Developed With Love Section */}
        <DevelopedByCard />
      </Container>
    </section>
  );
}
