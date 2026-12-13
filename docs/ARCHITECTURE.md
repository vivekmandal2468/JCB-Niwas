# Architecture & Design System Rules

## 1. Core Layout & Navigation Decisions

1. **No Top Navbar (Temporary Dev Header):**
   - Do **not** add navigation links (`Home`, `Feed`, `Profile`) to the top header.
   - [src/components/header.jsx](../src/components/header.jsx) is kept **temporarily during development** purely for the Light/Dark theme toggle + `Sign in` access, and will be **removed completely in the final polish** (at which point the theme toggle can live in Profile/floating utility).
2. **Sticky 3-Item Bottom Floating Dock:**
   - Implemented in [src/components/bottom-dock.jsx](../src/components/bottom-dock.jsx) wrapping [src/components/tab-bar.tsx](../src/components/tab-bar.tsx) (`variant="pill"`).
   - Contains **exactly 3 tabs**: `Home` (`/`), `Feed` (`/feed`), and `Profile` (`/profile`).
   - Mounted in [src/app/layout.js](../src/app/layout.js) inside `<Suspense fallback={null}>` (required when `cacheComponents: true` is active and a Client Component calls `usePathname()`).
   - **Upload Issue button rule:** There is **no `+` button in the global bottom dock**. The upload button will be a floating button in the **bottom-left corner of the `/feed` page only** (Next Phase).
3. **680px Centered Editorial Container & Whole-Page Dashed Frame:**
   - [src/app/layout.js](../src/app/layout.js) wraps `{children}` inside a continuous `max-w-[680px] mx-auto w-full flex-1 flex-col border-x border-dashed border-[#161513]/[0.12] dark:border-white/[0.12]` shell so vertical dashed guide rails run from top to bottom on every route.
   - [src/components/container.tsx](../src/components/container.tsx) (`mx-auto w-full max-w-[680px] px-4`) provides consistent `16px` horizontal padding inside that frame.
   - Home sections in [src/app/page.js](../src/app/page.js) are separated by horizontal dashed dividers (`divide-y divide-dashed`), with generous breathable vertical rhythm (`py-14 sm:py-20`, Hero `pt-14 pb-16 sm:pt-20 sm:pb-24`, Footer `pt-16 sm:pt-20`) matching the quote/footer cadence.

---

## 2. Dual-Theme System

Configured in [src/app/globals.css](../src/app/globals.css) with `@custom-variant dark (&:where(.dark, .dark *));` and persisted via `localStorage.getItem("jcb-theme")` + pre-hydration inline script in [src/app/layout.js](../src/app/layout.js).

| Token / Role | Light Mode ([DESIGN(motion-brew).md](../DESIGN(motion-brew).md)) | Dark Mode ([DESIGN-subhan.md](../DESIGN-subhan.md)) |
|---|---|---|
| Page Background | `#FFFFFF` | `#000000` |
| Strong Heading Ink | `#161513` | `#FFFFFF` |
| Secondary / Variant Ink | `#242423` | `#FAFAFA` |
| Body / Muted Ink | `#57544D` | `#A1A1A1` |
| Raised Surface | `#F5F5F5` / `#F6EFE9` | `#171717` |
| Hairline Border | `ring-[#161513]/[0.08]` | `ring-white/[0.08]` |
| Primary CTA Fill / Text | `#FFDD00` / `#000000` | `#FFFFFF` / `#000000` |
| Secondary Accent | `#E5484D` | `#C084FC` |
| Interface Transitions | `<= 0.3s` | `<= 0.5s` |

---

## 3. Typography (from `DESIGN-subhan.md`)

Loaded in [src/app/layout.js](../src/app/layout.js) via `next/font/google`:
- **Primary Sans (`--font-sans`):** `Inter`
  - Display `h1` (`Heading` default): `42px` mobile / `54px` desktop, weight `700`, line-height `1.06`, tracking `-0.035em` (aligned with Motion Brew hero proportions)
  - Section `h2`: `20px` mobile / `24px` desktop, weight `600`
  - Body (`body-md`): `14px`–`15px`, line-height `1.57`
- **Monospace (`--font-mono`):** `JetBrains Mono` (badges, timestamps, roll numbers, visitor counter)
- **Handwritten Accent (`--font-hand`):** `Caveat` (optional subtle callouts)

---

## 4. Next.js 16 & Windows Dev Notes

- **Server vs. Client Component Rule:** Do **not** pass callback/function props (e.g., `onChange`, `onFollowChange`) from a Server Component (`page.js`) to `"use client"` Motion Brew components (`ProfileCard`, `BlurAccordion`, `TabBar`, etc.). Wrap interactive usage in a `"use client"` component.
- **`cacheComponents: true` + `partialPrefetching: true`:** Any Client Component reading `usePathname()` or `useSearchParams()` inside a shared layout must be wrapped in `<Suspense>`. In authenticated Server Components (such as [src/app/profile/page.js](../src/app/profile/page.js)) calling Supabase SSR (`await cookies()` + `Date.now()` internally), call `await io()` from `next/cache` at the top inside `<Suspense>` to avoid `Date.now()` prerender errors.
- **Windows PowerShell 5.1 Motion Brew Installs:** PowerShell 5.1 does not support `&&` and aliases `curl` to `Invoke-WebRequest`. Always use `;` and `curl.exe --create-dirs -o src/components/<slug>.tsx https://motion-brew.com/r/<slug>.tsx`.
- **Smooth Scrolling:** Global Lenis smooth scroll is mounted via [src/components/smooth-scroll.jsx](../src/components/smooth-scroll.jsx) in [src/app/layout.js](../src/app/layout.js) (`autoRaf: true`, `anchors: true`, respects `prefers-reduced-motion`). Native `html { scroll-behavior: smooth }` is intentionally omitted in `globals.css` so it doesn't conflict with Lenis.
- **Standard Loading State Rule:** Every loading state across routes, sections, buttons, and modals must use `Loader` or `LiquidDots` from [src/components/loader.jsx](../src/components/loader.jsx) (and [src/app/loading.js](../src/app/loading.js) for route transitions) rather than ad-hoc spinners or skeleton pulses.
