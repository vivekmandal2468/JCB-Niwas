"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Container } from "@/components/container";

function syncFavicon(dark) {
  let link = document.getElementById("jcb-favicon");
  if (!link) {
    link = document.createElement("link");
    link.id = "jcb-favicon";
    link.rel = "icon";
    link.type = "image/svg+xml";
    document.head.appendChild(link);
  }
  link.setAttribute("href", dark ? "/icon-dark.svg" : "/icon-light.svg");
}

export function Header() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("jcb-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = saved ? saved === "dark" : prefersDark;

    document.documentElement.classList.toggle("dark", dark);
    syncFavicon(dark);
    setIsDark(dark);
    setMounted(true);
  }, []);

  function toggleTheme() {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("jcb-theme", next ? "dark" : "light");
    syncFavicon(next);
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
                className="stroke-[#FFDD00] dark:stroke-white"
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
                className="fill-[#E5484D] dark:fill-[#C084FC]"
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

        {/* Utility Controls: Theme Toggle + Sign In */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="grid size-9 cursor-pointer place-items-center rounded-full bg-[#F5F5F5] text-[#161513] ring-1 ring-inset ring-[#161513]/[0.08] transition-colors duration-200 hover:bg-[#DCDCDA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] dark:bg-[#171717] dark:text-[#FAFAFA] dark:ring-white/[0.08] dark:hover:bg-white/[0.12] dark:focus-visible:ring-white/40"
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

          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-full bg-[#161513] px-4 text-[13px] font-medium text-white transition-colors duration-200 hover:bg-[#242423] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] dark:bg-white dark:text-black dark:hover:bg-[#FAFAFA]/90 dark:focus-visible:ring-white/40"
          >
            Sign in
          </Link>
        </div>
      </Container>
    </header>
  );
}
