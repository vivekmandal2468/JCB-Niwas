"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/container";

const EASE = [0.22, 1, 0.36, 1];

export function TrustBanner() {
  const reduced = useReducedMotion();

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.28, ease: EASE }}
          className="relative overflow-hidden rounded-[16px] bg-[#161513] px-6 py-12 text-center ring-1 ring-inset ring-[#161513]/15 sm:py-16 dark:bg-[#171717] dark:ring-white/[0.12]"
        >
          {/* Hostel photograph background */}
          <Image
            src="/JCB.webp"
            alt="Sir Jagdish Chandra Bose Hostel, DTU"
            fill
            sizes="(max-width: 680px) 100vw, 680px"
            className="object-cover object-[center_52%] select-none"
            priority={false}
          />

          {/* Multi-stop gradient scrim for crisp text contrast over bright sunset & sandstone */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#161513]/60 via-[#161513]/68 to-[#161513]/85 dark:from-black/65 dark:via-black/72 dark:to-black/90"
          />

          {/* Subtle inner hairline highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[16px] ring-1 ring-inset ring-white/15 dark:ring-white/10"
          />

          {/* Foreground copy */}
          <div className="relative z-10 flex flex-col items-center">
            <span className="inline-flex items-center rounded-full bg-black/35 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-white/90 ring-1 ring-inset ring-white/15 backdrop-blur-sm">
              Trusted by 1000+ students
            </span>

            <div className="mt-5 flex flex-col items-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              <span className="font-mono text-[11px] font-semibold tracking-[0.26em] uppercase text-[#FFDD00] dark:text-[#C084FC]">
                Sir
              </span>
              <h2 className="mt-1 text-[26px] font-bold leading-[1.12] tracking-[-0.03em] text-white sm:text-[34px]">
                Jagdish Chandra Bose
              </h2>
              <span className="mt-2 font-mono text-[12px] font-semibold tracking-[0.3em] uppercase text-white/85 sm:text-[13px]">
                Hostel
              </span>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
