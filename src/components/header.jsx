"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { Container } from "@/components/container";
import { NotificationBell } from "@/components/hostel-alerts-layer";
import { playCue } from "@/lib/sound";
import { syncBrowserChrome } from "@/lib/theme";

const GITHUB_REPO_URL = "https://github.com/vivekmandal2468/JCB-Niwas";

export function Header() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("jcb-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = saved ? saved === "dark" : prefersDark;

    document.documentElement.classList.toggle("dark", dark);
    syncBrowserChrome(dark);
    setIsDark(dark);
    setMounted(true);
  }, []);

  function toggleTheme() {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("jcb-theme", next ? "dark" : "light");
    syncBrowserChrome(next);
    setIsDark(next);
  }

  return (
    <header className="w-full border-b border-dashed border-[#161513]/[0.12] py-4 dark:border-white/[0.12]">
      <Container className="flex items-center justify-between gap-3">
        {/* Brand Identity (no navbar links — navigation lives in the bottom dock) */}
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-[#161513] dark:focus-visible:ring-white/40"
        >
          <span className="grid size-8 place-items-center rounded-[9px] bg-[#161513] ring-1 ring-inset ring-[#161513]/15 transition-transform duration-150 group-hover:scale-[0.97] dark:bg-black dark:ring-white/20">
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              fill="none"
              className="size-7"
            >
              <path
                d="M19.5 8.5V17.2C19.5 20.95 16.55 23.5 12.9 23.5C10.5 23.5 8.65 22.25 7.9 20.3"
                className="stroke-[#9381FF] dark:stroke-white"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M13.5 9V15.8C13.5 17.55 12.1 18.8 10.3 18.8"
                className="stroke-white dark:stroke-[#A1A1A1]"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <circle
                cx="23.5"
                cy="9.5"
                r="2.2"
                className="fill-[#B8B8FF] dark:fill-[#9381FF]"
              />
            </svg>
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#161513] dark:text-white">
              JCB Niwas
            </span>
            <span className="mt-0.5 font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
              DTU · Hostel Portal
            </span>
          </div>
        </Link>

        {/* Utility Controls: Notifications + Theme Toggle + GitHub Star */}
        <div className="flex items-center gap-2">
          <NotificationBell />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="grid size-9 cursor-pointer place-items-center rounded-full bg-[#F8F7FF] text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 transition-colors duration-200 hover:bg-[#B8B8FF]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9381FF] dark:bg-[#171717] dark:text-[#FAFAFA] dark:ring-white/[0.08] dark:hover:bg-white/[0.12] dark:focus-visible:ring-white/40"
          >
            {!mounted || !isDark ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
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
            )}
          </button>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playCue("select", { emphasis: "subtle" })}
            aria-label="Star JCB Niwas repository on GitHub"
            title="Star on GitHub"
            className="group inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#161513] px-3.5 text-[13px] font-medium text-white transition-colors duration-200 hover:bg-[#242423] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] dark:bg-white dark:text-black dark:hover:bg-[#FAFAFA]/90 dark:focus-visible:ring-white/40"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="size-4 shrink-0"
            >
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
            </svg>
            <span>Star</span>
            <Star className="size-3.5 shrink-0 fill-[#B8B8FF] text-[#B8B8FF] transition-transform duration-200 group-hover:scale-110 group-hover:fill-[#9381FF] group-hover:text-[#9381FF] dark:fill-[#9381FF] dark:text-[#9381FF]" />
          </a>
        </div>
      </Container>
    </header>
  );
}
