# JCB Niwas — Project Documentation

> **Last Updated:** 2026-12-10  
> **App:** Hostel Portal for **Sir Jagdish Chandra Bose (JCB) Hostel, DTU**  
> **Working Style:** Built **step by step** (one section/feature at a time). Any AI or developer reading `docs/` should understand the exact decisions, current state, and next steps before writing code.

---

## 1. Tech Stack

- **Framework:** Next.js `16.5.0` (App Router, Turbopack, `reactCompiler: true`, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & Animation:** React `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `motion` (`^15.0.2`), `lenis`, `border-beam`, `@paper-design/shaders-react`, `clsx`, `tailwind-merge`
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
   - Public Home Page (`/`) remains open to all visitors.
   - Auth is triggered when accessing protected routes (`/feed`, `/profile`, `/admin`).
   - `profiles` table includes `role`: `'student' | 'admin' | 'super_admin'`.
3. **Profile Page (`/profile` — 3rd Section):**
   - Student/resident details, room/roll no/branch, account settings.
4. **Admin & Super Admin Page (`/admin`):**
   - Live editors for Student Council, Complaint Contacts, and Hostel Staff (reflected on Home Page).
   - Super Admin role management (promote/demote Admins).

### Next Phase (Deferred Until Current Phase Is Complete)
5. **8th-Semester Feed Section (`/feed`):**
   - Students upload problems (snapshot + floor + exact spot + category) and view/upvote others' tickets.
   - Floating **Upload Issue** button lives in the **bottom-left corner of `/feed` only** (not in the global `BottomDock`).
   - Full ticket lifecycle, 2/day limit, live color-changing timer, edit/delete locks, reject-resolution reopen flow, and Admin/Super Admin moderation (see [ROLES_AND_POWERS.md](./ROLES_AND_POWERS.md)).

---

## 3. Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Dual-theme specs, typography, layout rules, Next.js 16 constraints, and folder structure.
- [ROLES_AND_POWERS.md](./ROLES_AND_POWERS.md) — Role permissions for `Admin`, `Super Admin`, `Student (Ticket Raiser)`, and `Student (Viewer)`.
- [COMPONENTS_AND_PROGRESS.md](./COMPONENTS_AND_PROGRESS.md) — Every file in `src/`, installed Motion Brew components, seed data notes, and known cleanup items.
