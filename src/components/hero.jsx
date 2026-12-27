"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/container";
import { HeroPill } from "@/components/hero-pill";
import { Heading } from "@/components/heading";
import { BlurText } from "@/components/blur-text";

const EASE = [0.22, 1, 0.36, 1];

export function Hero() {
  const reduced = useReducedMotion();

  const fadeUp = (delay = 0) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.28, delay, ease: EASE },
        };

  return (
    <section className="pt-16 pb-14 sm:pt-24 sm:pb-20 md:pt-28 md:pb-24">
      <Container>
        <motion.div {...fadeUp(0)} className="flex justify-start">
          <HeroPill badge="DTU" label="J.C. Bose Hostel Portal" />
        </motion.div>

        <div className="mt-5">
          <Heading as="h1" size="display" className="max-w-[18ch]">
            <BlurText
              as="span"
              text="Faster fixes,"
              trigger="mount"
              by="word"
              stagger={0.08}
              duration={0.55}
              blur={10}
              delay={0.04}
              pieceClassName={[
                "pb-[0.06em] -mb-[0.06em] dark:bg-[linear-gradient(155deg,#ffffff_18%,#ededed_65%,#e4e4e4_100%)] dark:bg-clip-text dark:text-transparent",
                "pb-[0.06em] -mb-[0.06em] dark:bg-[linear-gradient(155deg,#efefef_0%,#dbdbdb_55%,#c4c4c4_100%)] dark:bg-clip-text dark:text-transparent",
              ]}
            />
            <br />
            <BlurText
              as="span"
              text="Zero Paperwork."
              trigger="mount"
              by="word"
              stagger={0.08}
              duration={0.55}
              blur={10}
              delay={0.2}
              pieceClassName={[
                "pb-[0.06em] -mb-[0.06em] dark:bg-[linear-gradient(155deg,#f4f4f4_0%,#dcdcdc_55%,#bdbdbd_100%)] dark:bg-clip-text dark:text-transparent",
                "pb-[0.06em] -mb-[0.06em] dark:bg-[linear-gradient(155deg,#cfcfcf_0%,#a3a3a3_55%,#767676_100%)] dark:bg-clip-text dark:text-transparent",
              ]}
            />
          </Heading>
        </div>

        <motion.p
          {...fadeUp(0.1)}
          className="mt-5 max-w-[44ch] text-[16px] leading-[1.6] text-[#57544D] sm:max-w-[48ch] sm:text-[17px] dark:text-[#A1A1A1]"
        >
          Skip the physical complaint register—upload a quick snapshot, track
          repair progress until you{" "}
          <span className="relative inline-block font-semibold text-[#161513] dark:text-white">
            verify the fix
            <svg
              aria-hidden="true"
              viewBox="0 0 120 10"
              fill="none"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -bottom-1 left-0 h-2.5 w-full text-[#9381FF] dark:text-[#B8B8FF]"
            >
              <motion.path
                d="M2 6.5C34 2.2 84 2.2 118 6"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.22, ease: EASE }}
              />
            </svg>
          </span>
          , and reach hostel attendants anytime.
        </motion.p>

        <motion.div
          {...fadeUp(0.15)}
          className="mt-10 flex flex-col items-start gap-3 sm:mt-11 sm:flex-row sm:items-center sm:gap-3.5"
        >
          <Link
            href="/feed"
            className="group inline-flex h-12 w-fit items-center justify-center gap-2.5 rounded-full bg-[#161513] px-6 text-[15px] font-medium text-white transition-colors duration-200 hover:bg-[#242423] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] focus-visible:ring-offset-2 dark:bg-white dark:text-black dark:hover:bg-[#FAFAFA]/90 dark:focus-visible:ring-white/40 dark:focus-visible:ring-offset-black"
          >
            <span>Report an Issue</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </Link>

          <a
            href="#directory"
            className="inline-flex h-12 w-fit items-center justify-center gap-2.5 rounded-full bg-[#9381FF] px-6 text-[15px] font-semibold text-white ring-1 ring-inset ring-[#9381FF]/20 transition-colors duration-200 hover:bg-[#826EF8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9381FF] focus-visible:ring-offset-2 dark:bg-[#171717] dark:font-medium dark:text-[#FAFAFA] dark:ring-white/[0.12] dark:hover:bg-white/[0.12] dark:focus-visible:ring-white/40 dark:focus-visible:ring-offset-black"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-[18px]"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>Hostel Directory</span>
          </a>
        </motion.div>
      </Container>
    </section>
  );
}
