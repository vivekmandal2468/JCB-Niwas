"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { Container } from "@/components/container";
import { VisitorBadge } from "@/components/visitor-badge";
import { useDynamicDates } from "@/lib/use-dates";

const EASE = [0.22, 1, 0.36, 1];
const ROTATE_MS = 8500;

const JCB_QUOTES = [
  '"The true laboratory is the mind, where behind illusions we uncover the laws of truth."',
  '"The scientist seldom knows contemporaneous reward; it is enough to possess the joy of creative service."',
  '"By continuous achievement alone we can justify our great ancestry."',
  '"Knowledge is never the exclusive possession of any favoured race; the whole world is interdependent."',
];

function ScrollWord({ word, index, total, progress, reduced }) {
  const start = (index / total) * 0.85;
  const end = Math.min(1, start + 0.22);
  const scrollOpacity = useTransform(progress, [start, end], [0.22, 1]);

  if (reduced) {
    return (
      <span className="inline-block text-[#161513] dark:text-white">
        {word}
      </span>
    );
  }

  return (
    <motion.span
      style={{ opacity: scrollOpacity }}
      className="inline-block text-[#161513] dark:text-white"
    >
      <motion.span
        initial={{ opacity: 0, y: 10, filter: "blur(12px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{
          duration: 0.75,
          delay: index * 0.055,
          ease: EASE,
        }}
        className="inline-block will-change-transform"
      >
        {word}
      </motion.span>
    </motion.span>
  );
}

function formatIST(date) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

function BlurredTime({ value, reduced }) {
  const chars = (value ?? "--:--:--").split("");

  return (
    <span
      className="inline-flex items-center font-mono tabular-nums"
      aria-label={value ? `IST time ${value}` : "Loading IST time"}
    >
      {chars.map((char, idx) =>
        char === ":" ? (
          <span key={`sep-${idx}`} aria-hidden="true" className="px-[0.5px]">
            :
          </span>
        ) : (
          <span
            key={`slot-${idx}`}
            className="relative inline-flex h-[1.2em] w-[0.65em] items-center justify-center overflow-hidden"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${idx}-${char}`}
                initial={
                  reduced
                    ? false
                    : { opacity: 0, y: 5, filter: "blur(3px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={
                  reduced
                    ? undefined
                    : { opacity: 0, y: -5, filter: "blur(3px)" }
                }
                transition={{ duration: 0.22, ease: EASE }}
                className="inline-block"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        ),
      )}
    </span>
  );
}

export function Footer() {
  const quoteRef = useRef(null);
  const reduced = useReducedMotion();
  const inView = useInView(quoteRef, { amount: 0.2 });

  const [quoteIdx, setQuoteIdx] = useState(0);
  const [clock, setClock] = useState(null);
  const { calendarYear } = useDynamicDates();

  const { scrollYProgress } = useScroll({
    target: quoteRef,
    offset: ["start 0.9", "end 0.55"],
  });

  useEffect(() => {
    if (reduced || !inView) return;
    const id = window.setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % JCB_QUOTES.length);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [reduced, inView]);

  useEffect(() => {
    const tick = () => setClock(formatIST(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentQuote = JCB_QUOTES[quoteIdx] ?? JCB_QUOTES[0];
  const words = currentQuote.split(" ");

  return (
    <footer className="border-t border-[#161513]/[0.06] pt-14 pb-28 sm:pt-18 sm:pb-32 dark:border-white/[0.06]">
      <Container>
        {/* 1. Scroll-Illuminated Rotating J.C. Bose Quotes */}
        <div ref={quoteRef} className="mx-auto max-w-[36ch] text-center sm:max-w-[520px]">
          <div className="flex min-h-[104px] items-center justify-center sm:min-h-[96px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.blockquote
                key={quoteIdx}
                exit={
                  reduced
                    ? undefined
                    : {
                        opacity: 0,
                        y: -8,
                        filter: "blur(10px)",
                        transition: { duration: 0.55, ease: EASE },
                      }
                }
                className="text-[20px] font-semibold leading-[1.38] tracking-[-0.02em] sm:text-[25px] md:text-[26px] md:leading-[1.32]"
              >
                {words.map((word, idx) => (
                  <span key={`${quoteIdx}-${idx}-${word}`}>
                    <ScrollWord
                      word={word}
                      index={idx}
                      total={words.length}
                      progress={scrollYProgress}
                      reduced={!!reduced}
                    />
                    {idx < words.length - 1 && " "}
                  </span>
                ))}
              </motion.blockquote>
            </AnimatePresence>
          </div>

          <p className="mt-3 text-[12px] font-medium tracking-[0.02em] text-[#57544D] sm:text-[13px] dark:text-[#A1A1A1]">
            Sir Jagadish Chandra Bose
          </p>

          {/* Subtle quote indicator dots */}
          <div
            className="mt-3 flex items-center justify-center gap-1.5"
            aria-label="Quote selector"
          >
            {JCB_QUOTES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setQuoteIdx(idx)}
                aria-label={`Show quote ${idx + 1}`}
                aria-pressed={quoteIdx === idx}
                className={`h-1.5 cursor-pointer rounded-full transition-all duration-200 ${
                  quoteIdx === idx
                    ? "w-4 bg-[#161513] dark:bg-white"
                    : "w-1.5 bg-[#161513]/20 hover:bg-[#161513]/40 dark:bg-white/20 dark:hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        </div>

        {/* 2. Liquid Metal Real Visitor Counter */}
        <div className="mt-9">
          <VisitorBadge />
        </div>

        {/* 3. Closing Callout */}
        <p className="mx-auto mt-10 max-w-[20ch] text-center text-[22px] font-bold leading-[1.2] tracking-[-0.025em] text-[#161513] sm:text-[26px] dark:text-white">
          Let&apos;s fix JCB Hostel together
        </p>

        {/* 4. Legal, Clock & Copyright */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#161513]/[0.06] pt-6 text-center sm:flex-row sm:text-left dark:border-white/[0.06]">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <p className="text-[12px] text-[#57544D] dark:text-[#A1A1A1]">
              &copy; {calendarYear}{" "}
              <span className="font-medium text-[#161513] dark:text-white">
                JCB Niwas
              </span>{" "}
              &middot; Sir J.C. Bose Hostel, DTU
            </p>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-[#269a5a] dark:bg-[#B8B8FF]"
              />
              <span className="font-hand text-[14px]">Peace out</span>
              <BlurredTime value={clock} reduced={!!reduced} />
            </div>
          </div>

          <div className="flex items-center gap-4 text-[12px]">
            <Link
              href="/privacy"
              className="text-[#57544D] transition-colors hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-[#FAFAFA]"
            >
              Privacy Policy
            </Link>
            <span
              aria-hidden="true"
              className="text-[#DCDCDA] dark:text-white/20"
            >
              /
            </span>
            <Link
              href="/terms"
              className="text-[#57544D] transition-colors hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-[#FAFAFA]"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
