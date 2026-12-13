# JCB Niwas — Project Documentation

> **Last Updated:** 2026-12-10  
> **App:** Hostel Portal for **Sir Jagdish Chandra Bose (JCB) Hostel, DTU**  
> **Working Style:** Built **step by step** (one section/feature at a time). Any AI or developer reading `docs/` should understand the exact decisions, current state, and next steps before writing code.

---

## 1. Tech Stack

- **Framework:** Next.js `16.5.0` (App Router, Turbopack, `reactCompiler: true`, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & Animation:** React `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `motion` (`^15.0.2`), `lenis`, `cuelume` (`bubble` theme minimal sound cues, ON by default, toggled in `/profile`), `border-beam`, `@paper-design/shaders-react`, `clsx`, `tailwind-merge`
- **Component Library Pattern:** Self-contained `.tsx` files from [Motion Brew](https://motion-brew.com/) stored in `src/components/`
- **Planned Backend & Email (Phase 2+):** **Supabase** (Auth, Postgres + RLS, Storage) + **Resend** (verification/OTP & ticket/status notifications)
- **Language Setup:** Mixed JS/JSX (`src/app/**`, custom `src/components/*.jsx`) + TS/TSX (`tsconfig.json` with `allowJs: true`, `jsx: react-jsx`, and `@/*` → `./src/*`)

---

## 2. Two-Phase Roadmap & Exact Build Sequence

### Current Phase (Foundation: Home, Auth, Profile, Admin)
1. **Home Page (`/`) — Navbar-free, Top-to-Bottom:**
   - [x] Theme & Font foundation (`globals.css`, `layout.js`)
   - [x] `Container`, `Header`, `Heading`, `HeroPill`, `Hero`
   - [x] Sticky 3-item `BottomDock` (`Home`, `Feed`, `Profile` via `TabBar`)
   - [x] Trust Banner (`Trusted by 1000+ students` / `Sir Jagdish Chandra Bose Hostel`)
   - [x] Student Council section (2-column Tailwind hairline grid: shows 4 initially + `More` button for remaining members; clicking opens customized `ProfileCard` modal)
   - [x] Complaint Contacts section (2-column Tailwind hairline grid: shows 4 initially + `More` button for remaining contacts; clicking opens `DirectoryDetailModal`)
   - [x] Hostel Staff section (2-column Tailwind hairline grid showing all 4 attendants + full-width Warden tile directly with no expandable panel; clicking opens customized `TeamMemberCard` modal)
   - [x] `Join the Community ->` section (`CommunityOrbit` wrapping `OrbitCard` with official WhatsApp Community invite URL)
   - [x] `Freq. Ask. Queries` (`FaqSection` wrapping `BlurAccordion` with `HOSTEL_FAQS`)
   - [x] Footer (`Footer` with scroll-illuminated J.C. Bose quote, `VisitorBadge` with `@paper-design/shaders-react` `LiquidMetal` border + `/api/visitors` real counter, live IST clock, and `BottomDock` clearance)
   - [x] Global `Loader` / `LiquidDots` component (`src/components/loader.jsx` + `src/app/loading.js`) standardized for every loading state across the app
2. **Auth System (`/login`, `/signup`, `/auth/callback` via Supabase Auth + Resend):**
   - [x] Foundation & DTU rules: `src/lib/dtu.js` (DTU email parser across 2018–2026 batches + PG/PhD), `src/lib/supabase/{client,server,admin,auth-access}.js` (`@dtu.ac.in` gate + non-DTU `admin_allowlist` exception + profile auto-sync), Next.js 16 `src/proxy.js` (keeps `/` public; guards `/feed`, `/profile`, `/admin`), and Supabase-backed `/api/visitors`.
   - [x] Auth UI & routes ([/login](../src/app/login/page.js), [/signup](../src/app/signup/page.js), [/auth/callback](../src/app/auth/callback/route.js), `/api/auth/check-access`, `/api/auth/sync-profile`) with `AuthPortal` (`AuthCard` + `OtpCode` + `Loader`) and live DTU roll/branch preview
   - `profiles` table includes `role`: `'student' | 'admin' | 'super_admin'`, plus nullable `phone`.
3. **Profile Page (`/profile` — 3rd Section):**
   - [x] Suspense-wrapped [/profile](../src/app/profile/page.js) + `ProfilePortal` + `PATCH /api/profile` using customized `ProfileMenu` (`Light`/`Dark`/`System` theme + favicon persistence, role badge, initials avatar fallback, read-only spaced DTU `full_name`, `roll_no`, and `branch`, room-number-only editing via `room_no`, Admin Dashboard shortcut, and Sign Out).
4. **Admin & Super Admin Page (`/admin`):**
   - [x] Supabase SQL migration & seed ([02_directory_contacts.sql](./sql/02_directory_contacts.sql)) + cached live directory loader ([directory.js](../src/lib/directory.js) using `'use cache'` + `cacheTag('directory-contacts')` with instant revalidation on edits and static fallback if table isn't initialized yet).
   - [x] Role-gated [/admin](../src/app/admin/page.js) workspace (`AdminPortal`) + APIs (`/api/admin/directory`, `/api/admin/residents`, `/api/admin/allowlist`) where Admins & Super Admins can add/edit/delete **Student Council**, **Complaint Contacts**, and **Hostel Staff** (reflected live on `/`) plus edit/update resident & staff details (`full_name`, `roll_no`, `branch`, `room_no`, `phone`).
   - [x] Super Admin role management to promote/demote `student` ↔ `admin` and pre-approve non-DTU emails in `admin_allowlist`.

### Next Phase (Deferred Until Current Phase Is Complete)
5. **8th-Semester Feed Section ([/feed](../src/app/feed/page.js)):**
   - Temporarily visible without login showing a clean "Coming in the next update" notice + anonymous `DevelopedByCard`; re-add `"/feed"` to `PROTECTED_PREFIXES` in [src/proxy.js](../src/proxy.js) when launching the full ticket workflow below:
   - Students upload problems (snapshot + floor + exact spot + category) and view/upvote others' tickets.
   - Floating **Upload Issue** button lives in the **bottom-left corner of `/feed` only** (not in the global `BottomDock`).
   - Full ticket lifecycle, 2/day limit, live color-changing timer, edit/delete locks, reject-resolution reopen flow, and Admin/Super Admin moderation (see [ROLES_AND_POWERS.md](./ROLES_AND_POWERS.md)).

---

## 3. Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Dual-theme specs, typography, layout rules, Next.js 16 constraints, and folder structure.
- [ROLES_AND_POWERS.md](./ROLES_AND_POWERS.md) — Role permissions for `Admin`, `Super Admin`, `Student (Ticket Raiser)`, and `Student (Viewer)`.
- [COMPONENTS_AND_PROGRESS.md](./COMPONENTS_AND_PROGRESS.md) — Every file in `src/`, installed Motion Brew components, seed data notes, and known cleanup items.
