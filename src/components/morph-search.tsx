"use client";

/**
 * MorphSearch, adapted from https://motion-brew.com/components/morph-search
 *
 * Trigger: focus, then type. A search pill that turns into a card on focus.
 * Each typed letter rises out of a light blur while the real input stays underneath.
 */

import * as React from "react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { type ClassValue, clsx } from "clsx";
import { Meh } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useAnimate,
  useAnimation,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const SearchIcon = (() => {
  interface SearchIconHandle {
    startAnimation: () => void;
    stopAnimation: () => void;
  }

  interface SearchIconProps extends React.HTMLAttributes<HTMLSpanElement> {
    size?: number;
    active?: boolean;
    strokeWidth?: number | string;
  }

  const SearchIcon = forwardRef<SearchIconHandle, SearchIconProps>(
    ({ onMouseEnter, onMouseLeave, className, size, active, style, strokeWidth, ...props }, ref) => {
      const controls = useAnimation();
      const isControlledRef = useRef(false);

      useImperativeHandle(ref, () => {
        isControlledRef.current = true;
        return {
          startAnimation: () => controls.start("animate"),
          stopAnimation: () => controls.start("normal"),
        };
      });

      const handleMouseEnter = useCallback(
        (e: React.MouseEvent<HTMLSpanElement>) => {
          if (isControlledRef.current) {
            onMouseEnter?.(e);
          } else {
            controls.start("animate");
          }
        },
        [controls, onMouseEnter],
      );

      const handleMouseLeave = useCallback(
        (e: React.MouseEvent<HTMLSpanElement>) => {
          if (isControlledRef.current) {
            onMouseLeave?.(e);
          } else {
            controls.start("normal");
          }
        },
        [controls, onMouseLeave],
      );

      const wrap = useRef<HTMLSpanElement>(null);
      const reduced = useReducedMotion();
      const [hosted, setHosted] = useState(false);

      useEffect(() => {
        const fake = {} as React.MouseEvent<HTMLSpanElement>;
        if (reduced) {
          setHosted(true);
          return;
        }
        if (active !== undefined) {
          setHosted(true);
          (active ? handleMouseEnter : handleMouseLeave)(fake);
          return;
        }
        const host = wrap.current?.parentElement?.closest<HTMLElement>(
          "button, a, [role=button], [role=menuitem], [role=tab], [role=switch], [role=radio], label",
        );
        setHosted(!!host);
        if (!host) return;
        const on = () => handleMouseEnter(fake);
        const off = () => handleMouseLeave(fake);
        host.addEventListener("pointerenter", on);
        host.addEventListener("pointerleave", off);
        return () => {
          host.removeEventListener("pointerenter", on);
          host.removeEventListener("pointerleave", off);
        };
      }, [active, reduced, handleMouseEnter, handleMouseLeave]);

      return (
        <span
          ref={wrap}
          className={cn(
            "inline-grid size-6 shrink-0 place-items-center align-middle [&>svg]:size-full",
            className,
          )}
          style={size ? { width: size, height: size, ...style } : style}
          onMouseEnter={hosted ? undefined : handleMouseEnter}
          onMouseLeave={hosted ? undefined : handleMouseLeave}
          {...props}
        >
          <motion.svg
            animate={controls}
            fill="none"
            height={size}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={strokeWidth ?? 2}
            transition={{ duration: 1, bounce: 0.3 }}
            variants={{
              normal: { x: 0, y: 0 },
              animate: {
                x: [0, 0, -3, 0],
                y: [0, -4, 0, 0],
              },
            }}
            viewBox="0 0 24 24"
            width={size}
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </motion.svg>
        </span>
      );
    },
  );

  SearchIcon.displayName = "SearchIcon";
  return SearchIcon;
})();

const XIcon = (() => {
  interface XIconHandle {
    startAnimation: () => void;
    stopAnimation: () => void;
  }

  interface XIconProps extends React.HTMLAttributes<HTMLSpanElement> {
    size?: number;
    active?: boolean;
    strokeWidth?: number | string;
  }

  const PATH_VARIANTS: Variants = {
    normal: { opacity: 1, pathLength: 1 },
    animate: { opacity: [0, 1], pathLength: [0, 1] },
  };

  const XIcon = forwardRef<XIconHandle, XIconProps>(
    ({ onMouseEnter, onMouseLeave, className, size, active, style, strokeWidth, ...props }, ref) => {
      const controls = useAnimation();
      const isControlledRef = useRef(false);

      useImperativeHandle(ref, () => {
        isControlledRef.current = true;
        return {
          startAnimation: () => controls.start("animate"),
          stopAnimation: () => controls.start("normal"),
        };
      });

      const handleMouseEnter = useCallback(
        (e: React.MouseEvent<HTMLSpanElement>) => {
          if (isControlledRef.current) {
            onMouseEnter?.(e);
          } else {
            controls.start("animate");
          }
        },
        [controls, onMouseEnter],
      );

      const handleMouseLeave = useCallback(
        (e: React.MouseEvent<HTMLSpanElement>) => {
          if (isControlledRef.current) {
            onMouseLeave?.(e);
          } else {
            controls.start("normal");
          }
        },
        [controls, onMouseLeave],
      );

      const wrap = useRef<HTMLSpanElement>(null);
      const reduced = useReducedMotion();
      const [hosted, setHosted] = useState(false);

      useEffect(() => {
        const fake = {} as React.MouseEvent<HTMLSpanElement>;
        if (reduced) {
          setHosted(true);
          return;
        }
        if (active !== undefined) {
          setHosted(true);
          (active ? handleMouseEnter : handleMouseLeave)(fake);
          return;
        }
        const host = wrap.current?.parentElement?.closest<HTMLElement>(
          "button, a, [role=button], [role=menuitem], [role=tab], [role=switch], [role=radio], label",
        );
        setHosted(!!host);
        if (!host) return;
        const on = () => handleMouseEnter(fake);
        const off = () => handleMouseLeave(fake);
        host.addEventListener("pointerenter", on);
        host.addEventListener("pointerleave", off);
        return () => {
          host.removeEventListener("pointerenter", on);
          host.removeEventListener("pointerleave", off);
        };
      }, [active, reduced, handleMouseEnter, handleMouseLeave]);

      return (
        <span
          ref={wrap}
          className={cn(
            "inline-grid size-6 shrink-0 place-items-center align-middle [&>svg]:size-full",
            className,
          )}
          style={size ? { width: size, height: size, ...style } : style}
          onMouseEnter={hosted ? undefined : handleMouseEnter}
          onMouseLeave={hosted ? undefined : handleMouseLeave}
          {...props}
        >
          <svg
            fill="none"
            height={size}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={strokeWidth ?? 2}
            viewBox="0 0 24 24"
            width={size}
            xmlns="http://www.w3.org/2000/svg"
          >
            <motion.path animate={controls} d="M18 6 6 18" variants={PATH_VARIANTS} />
            <motion.path
              animate={controls}
              d="m6 6 12 12"
              transition={{ delay: 0.2 }}
              variants={PATH_VARIANTS}
            />
          </svg>
        </span>
      );
    },
  );

  XIcon.displayName = "XIcon";
  return XIcon;
})();

const GLIDE = [0.22, 1, 0.36, 1] as const;

export interface SearchItem {
  id?: string;
  /** Main line shown and matched. */
  title: string;
  /** Second line (also searchable). */
  subtitle?: string;
  /** Optional extra searchable text (roll no, email, branch, room, etc.). */
  keywords?: string;
  /** Optional badge label on the right side of the result row. */
  badge?: string;
}

export interface MorphSearchProps {
  items?: SearchItem[];
  placeholder?: string;
  limit?: number;
  onSelect?: (item: SearchItem) => void;
  className?: string;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[4px] bg-[#9381FF]/20 px-px text-inherit dark:bg-[#9381FF]/30">
        {text.slice(at, at + query.length)}
      </mark>
      {text.slice(at + query.length)}
    </>
  );
}

export const MorphSearch = React.forwardRef<HTMLDivElement, MorphSearchProps>(function MorphSearch(
  { items = [], placeholder = "Search people", limit = 6, onSelect, className },
  forwardedRef,
) {
  const reduceMotion = !!useReducedMotion();
  const uid = React.useId();
  const listId = `${uid}-list`;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [card, animateCard] = useAnimate<HTMLDivElement>();
  React.useImperativeHandle(forwardedRef, () => card.current as HTMLDivElement);
  const [query, setQuery] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [tilt, setTilt] = React.useState(0);

  const q = query.trim();
  const ql = q.toLowerCase();
  const results = React.useMemo(
    () =>
      q
        ? items
            .filter((it) =>
              [it.title, it.subtitle, it.keywords]
                .filter(Boolean)
                .some((field) => String(field).toLowerCase().includes(ql)),
            )
            .slice(0, limit)
        : [],
    [items, q, ql, limit],
  );

  const open = focused && q.length > 0;
  const lifted = focused || query.length > 0;

  React.useEffect(() => setActive(0), [q]);

  const prevCount = React.useRef(results.length);
  React.useEffect(() => {
    if (
      open &&
      results.length === 0 &&
      prevCount.current !== 0 &&
      !reduceMotion &&
      card.current
    ) {
      animateCard(
        card.current,
        { x: [0, -6, 6, -4, 4, -2, 0] },
        { duration: 0.4, ease: "easeOut" },
      );
    }
    prevCount.current = results.length;
  }, [results.length, open, reduceMotion, animateCard, card]);

  const pick = (item: SearchItem) => {
    setQuery(item.title);
    onSelect?.(item);
    inputRef.current?.blur();
  };

  const clear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className={cn("relative w-full max-w-full", className)}>
      <motion.div
        ref={card}
        animate={{ scale: lifted ? 1.01 : 1 }}
        transition={{ duration: 0.3, ease: GLIDE }}
        className={cn(
          "overflow-hidden rounded-[22px] ring-1 ring-inset transition-colors duration-300",
          lifted
            ? "bg-white ring-[#B8B8FF]/70 shadow-[0_14px_34px_-14px_rgba(147,129,255,0.28)] dark:bg-[#141414] dark:ring-[#9381FF]/40"
            : "bg-[#F8F7FF] ring-[#B8B8FF]/45 dark:bg-white/[0.06] dark:ring-white/[0.1]",
        )}
      >
        <div className="flex h-12 items-center gap-2.5 px-4">
          <motion.span
            animate={{ rotate: tilt, scale: focused ? 1.05 : 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className={cn(
              "flex shrink-0",
              focused ? "text-[#9381FF]" : "text-[#57544D] dark:text-[#A1A1A1]",
            )}
          >
            <SearchIcon className="size-[18px]" strokeWidth={2.25} />
          </motion.span>

          <div className="relative min-w-0 flex-1">
            <input
              ref={inputRef}
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                open && results[active] ? `${uid}-opt-${active}` : undefined
              }
              aria-label={placeholder}
              value={query}
              maxLength={80}
              placeholder={placeholder}
              spellCheck={false}
              onFocus={() => {
                setFocused(true);
                setTilt(-14);
                window.setTimeout(() => setTilt(0), 160);
              }}
              onBlur={() => setFocused(false)}
              onChange={(e) => {
                setQuery(e.target.value);
                setTilt((t) => (t === 0 ? -8 : 0));
                window.setTimeout(() => setTilt(0), 120);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && results.length) {
                  e.preventDefault();
                  setActive((a) => (a + 1) % results.length);
                }
                if (e.key === "ArrowUp" && results.length) {
                  e.preventDefault();
                  setActive((a) => (a - 1 + results.length) % results.length);
                }
                if (e.key === "Enter" && open && results[active]) {
                  e.preventDefault();
                  pick(results[active]!);
                }
                if (e.key === "Escape") {
                  if (query) {
                    e.preventDefault();
                    setQuery("");
                  } else {
                    inputRef.current?.blur();
                  }
                }
              }}
              className="w-full bg-transparent text-[16px] text-transparent caret-[#161513] outline-none selection:bg-[#9381FF]/20 selection:text-transparent placeholder:text-[#57544D]/70 sm:text-[14px] dark:caret-white dark:selection:bg-[#9381FF]/35 dark:placeholder:text-[#A1A1A1]/60"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre text-[16px] text-[#161513] sm:text-[14px] dark:text-white"
            >
              {Array.from(query).map((ch, i) => (
                <motion.span
                  key={`${i}-${ch}`}
                  className="inline-block"
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 6, filter: "blur(4px)" }
                  }
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.28, ease: GLIDE }}
                >
                  {ch}
                </motion.span>
              ))}
            </span>
          </div>

          <AnimatePresence initial={false}>
            {query && (
              <motion.button
                key="clear"
                type="button"
                aria-label="Clear search"
                onMouseDown={(e) => e.preventDefault()}
                onClick={clear}
                initial={{ opacity: 0, scale: 0.4, rotate: -90 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.4, rotate: 90 }}
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.85 }}
                transition={{ duration: 0.25, ease: GLIDE }}
                className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-[#57544D] outline-none transition-colors hover:bg-[#161513]/[0.06] hover:text-[#161513] focus-visible:ring-2 focus-visible:ring-[#9381FF] dark:text-[#A1A1A1] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <XIcon className="size-4" strokeWidth={2.25} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="results"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: GLIDE }}
            >
              <div className="mx-4 h-px bg-[#161513]/[0.08] dark:bg-white/[0.08]" />
              <ul
                id={listId}
                role="listbox"
                aria-label="Results"
                className="relative p-1.5"
                onPointerLeave={() => setActive(0)}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {results.length ? (
                    results.map((item, i) => (
                      <motion.li
                        key={item.id ?? `${item.title}-${i}`}
                        id={`${uid}-opt-${i}`}
                        role="option"
                        aria-selected={i === active}
                        layout={!reduceMotion}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          transition: {
                            duration: 0.28,
                            ease: GLIDE,
                            delay: i * 0.04,
                          },
                        }}
                        exit={{ opacity: 0, transition: { duration: 0.12 } }}
                        transition={{ layout: { duration: 0.3, ease: GLIDE } }}
                        onPointerEnter={() => setActive(i)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pick(item)}
                        className="relative flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2.5"
                      >
                        {i === active && (
                          <motion.span
                            layoutId={`${uid}-hl`}
                            transition={{ duration: 0.22, ease: GLIDE }}
                            className="absolute inset-0 rounded-2xl bg-[#F8F7FF] ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-white/[0.08] dark:ring-white/[0.1]"
                          />
                        )}
                        <div className="relative min-w-0">
                          <p className="truncate text-sm font-medium tracking-[-0.01em] text-[#161513] dark:text-white">
                            <Highlight text={item.title} query={q} />
                          </p>
                          {item.subtitle && (
                            <p className="mt-0.5 truncate font-mono text-[11.5px] text-[#57544D] dark:text-[#A1A1A1]">
                              <Highlight text={item.subtitle} query={q} />
                            </p>
                          )}
                        </div>
                        {item.badge && (
                          <span className="relative shrink-0 rounded-full bg-[#161513]/[0.06] px-2 py-0.5 font-mono text-[10px] font-medium text-[#57544D] dark:bg-white/[0.1] dark:text-[#A1A1A1]">
                            {item.badge}
                          </span>
                        )}
                      </motion.li>
                    ))
                  ) : (
                    <motion.li
                      key="empty"
                      role="option"
                      aria-selected={false}
                      aria-disabled
                      initial="hidden"
                      animate="shown"
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      variants={{
                        shown: { transition: { staggerChildren: 0.06 } },
                      }}
                      className="flex flex-col items-center px-4 pb-4 pt-5 text-center"
                    >
                      <motion.span
                        variants={{
                          hidden: { opacity: 0, scale: 0.7 },
                          shown: { opacity: 1, scale: 1 },
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 22,
                        }}
                        className="relative grid size-11 place-items-center rounded-full bg-[#F8F7FF] text-[#57544D] dark:bg-white/8 dark:text-[#A1A1A1]"
                      >
                        <motion.span
                          initial={{ rotate: 0 }}
                          animate={
                            reduceMotion
                              ? undefined
                              : { rotate: [0, -12, 10, -6, 0] }
                          }
                          transition={{
                            duration: 0.9,
                            ease: "easeInOut",
                            delay: 0.15,
                          }}
                          className="flex"
                        >
                          <Meh className="size-5" strokeWidth={2} />
                        </motion.span>
                        <motion.span
                          aria-hidden
                          initial={{ opacity: 0, scale: 0.4, x: -4, y: 4 }}
                          animate={{
                            opacity: 1,
                            scale: 1,
                            x: 0,
                            y: 0,
                            rotate: reduceMotion ? 0 : [0, 14, -10, 6, 0],
                          }}
                          transition={{
                            opacity: { duration: 0.2, delay: 0.3 },
                            scale: {
                              type: "spring",
                              stiffness: 500,
                              damping: 16,
                              delay: 0.3,
                            },
                            x: {
                              type: "spring",
                              stiffness: 500,
                              damping: 16,
                              delay: 0.3,
                            },
                            y: {
                              type: "spring",
                              stiffness: 500,
                              damping: 16,
                              delay: 0.3,
                            },
                            rotate: {
                              duration: 0.8,
                              ease: "easeInOut",
                              delay: 0.45,
                            },
                          }}
                          className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-white text-[12px] font-semibold text-[#161513] shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-zinc-800 dark:text-zinc-200"
                        >
                          ?
                        </motion.span>
                      </motion.span>
                      <motion.p
                        variants={{
                          hidden: { opacity: 0, y: 6 },
                          shown: { opacity: 1, y: 0 },
                        }}
                        transition={{ duration: 0.3, ease: GLIDE }}
                        className="mt-3 max-w-full truncate text-sm font-medium text-[#161513] dark:text-white"
                      >
                        No matches for &ldquo;{q}&rdquo;
                      </motion.p>
                      <motion.p
                        variants={{
                          hidden: { opacity: 0, y: 6 },
                          shown: { opacity: 1, y: 0 },
                        }}
                        transition={{ duration: 0.3, ease: GLIDE }}
                        className="mt-1 text-[12px] text-[#57544D] dark:text-[#A1A1A1]"
                      >
                        Try searching by name, roll number, room, or email.
                      </motion.p>
                      <motion.button
                        type="button"
                        variants={{
                          hidden: { opacity: 0, y: 6 },
                          shown: { opacity: 1, y: 0 },
                        }}
                        transition={{ duration: 0.3, ease: GLIDE }}
                        whileTap={{ scale: 0.95 }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={clear}
                        className="mt-3.5 cursor-pointer rounded-full bg-[#F8F7FF] px-3.5 py-1.5 text-[12px] font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 transition-colors hover:bg-[#B8B8FF]/25 outline-none focus-visible:ring-2 focus-visible:ring-[#9381FF] dark:bg-white/8 dark:text-white dark:ring-white/10 dark:hover:bg-white/12"
                      >
                        Clear search
                      </motion.button>
                    </motion.li>
                  )}
                </AnimatePresence>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <span className="sr-only" aria-live="polite">
        {open
          ? results.length
            ? `${results.length} ${results.length === 1 ? "result" : "results"}`
            : "No matches"
          : ""}
      </span>
    </div>
  );
});
