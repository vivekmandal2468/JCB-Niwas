# Components, Seed Data & Progress Log

## 1. App Router & Config Files

| File | Status | Purpose |
|---|---|---|
| [tsconfig.json](../tsconfig.json) | Active | TS config (`jsx: react-jsx`, `allowJs: true`, `@/*` → `./src/*`) |
| [next.config.mjs](../next.config.mjs) | Active | `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`, Turbopack CSS |
| [src/app/globals.css](../src/app/globals.css) | Active | `@custom-variant dark`, Light (`Motion Brew`) + Dark (`Syed Subhan`) CSS vars, font mappings |
| [src/app/layout.js](../src/app/layout.js) | Active | Loads `Inter`, `JetBrains_Mono`, `Caveat`; theme-adaptive `metadata.icons` (`/icon-light.svg` & `/icon-dark.svg`); pre-hydration theme + favicon sync script; mounts `<SmoothScroll />`; wraps `{children}` in full-height `680px` `border-x border-dashed` frame; mounts `<BottomDock />` in `<Suspense>` |
| [src/app/loading.js](../src/app/loading.js) | Active | Route-level Next.js App Router loading fallback rendering `<Loader variant="section" />` |
| [public/icon-light.svg](../public/icon-light.svg) & [public/icon-dark.svg](../public/icon-dark.svg) | Active | Theme-adaptive double-ribbon `J` + signal-dot SVG favicons (`#161513`/`#FFDD00`/`#E5484D` light vs `#000000`/`#FFFFFF`/`#C084FC` dark) |
| [src/app/page.js](../src/app/page.js) | Complete (Home UI + Live Directory) | Renders full Home Page top-to-bottom with `divide-y divide-dashed` section dividers and Suspense-wrapped `<LiveDirectorySections />` wired to `getDirectoryData()` |
| [src/lib/hostel-data.js](../src/lib/hostel-data.js) & [src/lib/directory.js](../src/lib/directory.js) | Active | Static seed data (`DIRECTORY_CONTACTS`, `WHATSAPP_COMMUNITY_URL`, `HOSTEL_FAQS`) + cached Supabase loader (`'use cache'`, `cacheTag('directory-contacts')`) with graceful fallback to seed data |
| [docs/sql/02_directory_contacts.sql](./sql/02_directory_contacts.sql) | Ready to Run | Idempotent Supabase SQL migration + RLS + 22-contact seed for `public.directory_contacts` |
| [src/lib/dtu-names.js](../src/lib/dtu-names.js) | Active | Dynamic-programming Indian & DTU student name segmenter (`segmentConcatenatedWord`) splitting concatenated email prefixes like `"vivekkumarmandal"` → `"Vivek Kumar Mandal"` without over-splitting single names |
| [src/lib/dtu.js](../src/lib/dtu.js) | Active | DTU domain checker (`@dtu.ac.in`), roll parser (`2KYY`/`YY`, 2025 vs 2026 1st-year group shifts, B.Tech/Evening/B.Des/BBA/BAE/M.Tech/M.Sc/MA/M.Des/MBA/PhD), and email profile extractor (`fullName` via `dtu-names.js`, `rollNo`, `branch`, `avatarUrl`) |
| [src/lib/supabase/client.js](../src/lib/supabase/client.js), [server.js](../src/lib/supabase/server.js), [admin.js](../src/lib/supabase/admin.js), [auth-access.js](../src/lib/supabase/auth-access.js) | Active | Browser/Server/Admin Supabase clients + `@dtu.ac.in` / `admin_allowlist` enforcement & profile sync |
| [src/proxy.js](../src/proxy.js) | Active | Next.js 16 session refresh + route guard (keeps `/` and placeholder `/feed` public for now; redirects unauthenticated visitors on `/profile`, `/admin` to `/login`; restore `/feed` protection in Phase 2) |
| [src/app/api/visitors/route.js](../src/app/api/visitors/route.js) | Active | `GET` / `POST` unique visitor counter using `HttpOnly` cookie (`jcb_vid`) + `visitorId` deduplication + Supabase `visitor_stats` / `increment_visitor_count()` RPC (with `data/visitors.json` fallback) |
| [src/app/api/auth/check-access/route.js](../src/app/api/auth/check-access/route.js) & [sync-profile/route.js](../src/app/api/auth/sync-profile/route.js) | Active | Server-side DTU/Admin email gate check + `profiles` sync (`full_name`, `roll_no`, `branch`, `avatar_url`, `role`) |
| [src/app/auth/callback/route.js](../src/app/auth/callback/route.js) | Active | Exchanges OAuth/email confirmation `code` for session and enforces DTU/allowlist check before redirecting |
| [src/app/login/page.js](../src/app/login/page.js) & [signup/page.js](../src/app/signup/page.js) | Built | Suspense-wrapped auth routes mounting `<AuthPortal />` |
| [src/app/profile/page.js](../src/app/profile/page.js) & [api/profile/route.js](../src/app/api/profile/route.js) | Built | Suspense-wrapped Profile route loading `profiles` (auto-backfilling spaced DTU names on older unspaced profiles) + `GET`/`PATCH` handler (students can update `room_no` only; `admin` / `super_admin` can also update `full_name` & `phone`) |
| [src/app/admin/page.js](../src/app/admin/page.js) & `api/admin/*` | Built | Role-gated Admin & Super Admin route (`directory`, `residents`, `allowlist` APIs) with live `revalidateTag('directory-contacts', { expire: 0 })` + `revalidatePath('/')` |
| [src/app/feed/page.js](../src/app/feed/page.js) | Placeholder (Phase 2, Temporarily Public) | Short "Next Update" notice page replacing 404 (temporarily open without login until 8th-Semester Problem Feed launches), paired below with anonymous `DevelopedByCard` using `/myPic.webp` |
| [src/app/privacy/page.js](../src/app/privacy/page.js) & [terms/page.js](../src/app/terms/page.js) | Built | Policy & Terms pages linked from `Footer`, sharing `LegalPage` editorial layout |
| [src/lib/dates.js](../src/lib/dates.js) & [src/lib/use-dates.js](../src/lib/use-dates.js) | Active | Automatic IST calendar year (`&copy;` rolls Jan 1) & DTU academic session (`getAcademicYearLabel()` rolls Aug 1, e.g. `2026–27` → `2027–28`) |
| [src/lib/sound.js](../src/lib/sound.js) | Active | Minimal `cuelume` Web Audio wrapper (`SOUND_THEME = "bubble"`, `DEFAULT_VOLUME = 0.55`, ON by default via `localStorage` key `jcb-sound`, `unlockSound()`, `setSoundPreference()`, `playCue()`) |
| [src/app/lib/utils.js](../src/app/lib/utils.js) | Active | `cn()` helper using `clsx` and `tailwind-merge` |

---

## 2. Custom Project Components (`src/components/`)

| Component | File | Status | Notes |
|---|---|---|---|
| `Container` | [container.tsx](../src/components/container.tsx) | Built | `max-w-[680px] mx-auto w-full px-4`, supports `as` prop |
| `Header` | [header.jsx](../src/components/header.jsx) | Built | Double-ribbon `J` + signal-dot SVG emblem (`JCB Niwas`), Light/Dark theme + live favicon toggle (`jcb-theme`), `Sign in` pill (`/login`); no nav links |
| `Heading` | [heading.jsx](../src/components/heading.jsx) | Built | Reusable `h1`–`h3` (`display` 42px/54px `leading-[1.06]`, `section` 20px/24px, `sub` 17px) |
| `HeroPill` | [hero-pill.jsx](../src/components/hero-pill.jsx) | Built | Soft `#F5F5F5` pill (`#171717` dark) with crisp white `DTU` chip + `J.C. Bose Hostel Portal`, wrapped with `border-beam` (`size="line"`, `colorVariant="colorful"`, theme-synced); clicking triggers hidden `SakuraRain` surprise (re-trigger locked until current animation finishes) |
| `Hero` | [hero.jsx](../src/components/hero.jsx) | Built | Motion Brew-inspired hero (`Faster Fixes, Zero Paperwork.` animated via `BlurText`, crisp solid `#161513` in light mode and dark-mode-only metallic white-to-grey diagonal gradient, bold `verify the fix` with animated `#E5484D`/`#C084FC` underline, `w-fit` pill CTAs: black `Report an Issue →` + yellow `Hostel Directory`) |
| `TrustBanner` | [trust-banner.jsx](../src/components/trust-banner.jsx) | Built | 2nd Home section: `/JCB.webp` photo background with dark gradient scrim + frosted `Trusted by 1000+ students` badge and `Sir Jagdish Chandra Bose Hostel` lockup |
| `StudentCouncil` | [student-council.jsx](../src/components/student-council.jsx) | Built | 3rd Home section (`#directory`): 2-column Tailwind hairline grid with hatched side rails, shows 4 initially + `More (6)` spring/velocity-blur accordion (matching `BlurAccordion`) for the remaining 6 members, opens customized `ProfileCard` modal on click |
| `DirectoryDetailModal` | [directory-detail-modal.jsx](../src/components/directory-detail-modal.jsx) | Built | Compact detail modal used by `ComplaintContacts` (aurora header & theme matching `ProfileCard`, `Call` + `Copy`) |
| `ComplaintContactCard` | [complaint-contact-card.jsx](../src/components/complaint-contact-card.jsx) | Built | Separate small Tailwind-grid tile component matching `StudentCouncil` boxes (uniform theme, icon, `role_title`, `person_name` only; opens `DirectoryDetailModal` on click) |
| `ComplaintContacts` | [complaint-contacts.jsx](../src/components/complaint-contacts.jsx) | Built | 4th Home section rendering `MAINTENANCE_CONTACTS` in the 2-column Tailwind hairline grid (shows 4 initially + `More (3)` spring/velocity-blur toggle) |
| `HostelStaff` | [hostel-staff.jsx](../src/components/hostel-staff.jsx) | Built | 5th Home section matching `StudentCouncil` & `ComplaintContacts` 2-column Tailwind hairline grid (all 4 attendants + full-width Warden tile directly visible, no expandable panel, sun/moon/shield shift icons; clicking opens customized `TeamMemberCard` modal) |
| `CommunityOrbit` | [community-orbit.jsx](../src/components/community-orbit.jsx) | Built | 6th Home section wrapping `OrbitCard` for the official JCB Hostel WhatsApp Community (uses initials discs from real hostel contacts + live `WHATSAPP_COMMUNITY_URL`) |
| `FaqSection` | [faq-section.jsx](../src/components/faq-section.jsx) | Built | 7th Home section (`Freq. Ask. Queries`) wrapping `BlurAccordion` with `HOSTEL_FAQS` |
| `Footer` | [footer.jsx](../src/components/footer.jsx) | Built | Rotating 4 Sir J.C. Bose quotes (8.5s auto-rotate when in view + smooth `0.55s` blur-out & `0.75s` word-by-word `blur(12px)` reveal + scroll-illuminated `useScroll`/`useTransform` + selector dots), `VisitorBadge`, closing callout, legal links, blurred digit-reveal live IST clock (`Peace out`), and `pb-28`/`pb-32` clearance for `BottomDock` |
| `VisitorBadge` | [visitor-badge.jsx](../src/components/visitor-badge.jsx) | Built | Real ordinal unique-visitor counter (works for signed-out & signed-in visitors via `jcb_vid` `HttpOnly` cookie + `jcb-visitor-id` + `/api/visitors`) framed by `<LiquidMetal />` shader border, using `<LiquidDots size="xs" />` while fetching |
| `Loader`, `LiquidDots` | [loader.jsx](../src/components/loader.jsx) | Built | Standard SVG gooey liquid-dots loader (`@amicro/liquid-dots`-style metaball `feGaussianBlur` + `feColorMatrix`) for every loading state (`inline`, `section`, `fullscreen`; `xs`/`sm`/`md`/`lg`; dual-theme + reduced-motion safe) |
| `BottomDock` | [bottom-dock.jsx](../src/components/bottom-dock.jsx) | Built | Fixed bottom 3-item dock (`Home`, `Feed`, `Profile`) wrapping `TabBar`, synced via `usePathname`/`useRouter` |
| `SmoothScroll` | [smooth-scroll.jsx](../src/components/smooth-scroll.jsx) | Built | App-wide Lenis smooth scrolling (`autoRaf`, anchor links, `prefers-reduced-motion` guard) mounted in `layout.js` |
| `SoundProvider` | [sound-provider.jsx](../src/components/sound-provider.jsx) | Built | App-wide `cuelume` lifecycle helper mounted in `layout.js` (syncs `jcb-sound`, unlocks Web Audio cleanly on first user interaction) |
| `SakuraRain` | [sakura-rain.jsx](../src/components/sakura-rain.jsx) | Built | Hidden Easter-egg HTML5 canvas cherry blossom shower (5-petal blossoms + notched sakura petals) triggered by clicking `HeroPill`; spawns for 6.5s then fades out smoothly |
| `AuthPortal` | [auth-portal.jsx](../src/components/auth-portal.jsx) | Built | Interactive Login / Signup + 6-digit OTP verification flow (`AuthCard` ↔ `OtpCode` + `Loader`), Google OAuth, password reset, live DTU Name/Roll/Branch preview, and `@dtu.ac.in`/allowlist checks |
| `ProfilePortal` | [profile-portal.jsx](../src/components/profile-portal.jsx) | Built | Resident Profile page controller wrapping customized `ProfileMenu`, read-only DTU credentials for students (`room_no`-only edit) and full `full_name`/`room_no`/`phone` edit for Admins, global Light/Dark/System theme & favicon persistence, role-gated `/admin` shortcut, and Sign Out (`Loader`) |
| `AdminPortal` | [admin-portal.jsx](../src/components/admin-portal.jsx) | Built | Role-gated Admin & Super Admin console with Motion spring tabs (`Student Council`, `Complaint Contacts`, `Hostel Staff`, `Residents & Details`), live Home Page directory CRUD, resident/staff detail editing, and Super Admin role promotion + `admin_allowlist` manager |
| `DevelopedByCard` | [developed-by-card.jsx](../src/components/developed-by-card.jsx) | Built | Minimal anonymous portrait card on `/feed` displaying `/myPic.webp` with `TeamMemberCard`'s `PhotoPixels`, blur-to-sharp reveal, and 3D tilt animation + "Developed with love" only |
| `LegalPage` | [legal-page.jsx](../src/components/legal-page.jsx) | Built | Shared dual-theme editorial policy layout used by `/privacy` and `/terms` |

---

## 3. Downloaded Motion Brew Components (`src/components/`)

| Export(s) | File | Intended Use | Dark-Mode Adapted? |
|---|---|---|---|
| `TabBar`, `TabItem`, `TabIcon`, `TabBarVariant`, `TabBarProps` | [tab-bar.tsx](../src/components/tab-bar.tsx) | Global sticky 3-tab bottom dock | Yes (`#171717` surface, `white/[0.12]` active pill) |
| `BlurAccordion`, `BlurAccordionItem`, `BlurAccordionProps` | [blur-accordion.tsx](../src/components/blur-accordion.tsx) | Home Page `Freq. Ask. Queries` FAQ section (`FaqSection`) | Yes (`#F5F5F5` light / `#171717` dark via `FaqSection`) |
| `ProfileCard`, `ProfileStat`, `ProfileInfoCard`, `ProfileCardProps` | [profile-card.tsx](../src/components/profile-card.tsx) | Student Council detail modal card (`StudentCouncil`) | Yes (initials avatar fallback, `infoCards` Room/Roll/Term, `phoneNumber` Call+Copy, `onClose`, warm aurora cover, dual theme) |
| `TeamMemberCard`, `SocialLink`, `SocialKind`, `TeamMemberCardProps` | [team-member-card.tsx](../src/components/team-member-card.tsx) | Hostel Staff & Warden detail modal card (`HostelStaff`) | Yes (initials portrait fallback, `badgeLabel`, `detailLabel` Shift/Office, `phoneNumber` Call+Copy, `hideConnect` for office-only Warden, `alwaysOpen`, `onClose`, IST time, dual theme) |
| `OrbitCard`, `OrbitMember`, `OrbitCardProps` | [orbit-card.tsx](../src/components/orbit-card.tsx) | Community WhatsApp CTA (`CommunityOrbit`) | Yes (extended external link `target="_blank"` + wrapped in dual-theme `Container`) |
| `AuthCard`, `AuthMode`, `AuthProvider`, `AuthDetails`, `AuthCardProps` | [auth-card.tsx](../src/components/auth-card.tsx) | Login / Signup page (`AuthPortal`) | Yes (`#171717` surface, compulsory `Room No.` field on signup instead of manual Name, `bg-[#161513]`/`dark:bg-white` CTA, `LiquidDots`, `providers` filter, `onEmailChange`, `notice`) |
| `OtpCode`, `OtpChannel`, `OtpCodeProps` | [otp-code.tsx](../src/components/otp-code.tsx) | Email OTP verification (`AuthPortal`) | Yes (`#171717` surface, dark digit boxes & confirmation rows, `LiquidDots`, `verifiedAt` timestamp fix) |
| `ProfileMenu`, `ProfileMenuItem`, `ProfileTheme`, `ProfileMenuProps` | [profile-menu.tsx](../src/components/profile-menu.tsx) | Profile Page ([ProfilePortal](../src/components/profile-portal.jsx)) | Yes (`#171717` surface, initials avatar fallback, `roleBadge`, `subtitle`, `Sound` On/Off toggle, `signOutBusy` with `LiquidDots`) |
| `BlurText`, `BlurTextProps` | [blur-text.tsx](../src/components/blur-text.tsx) | Hero `<h1>` word-by-word blur reveal (`Hero`) + optional `pieceClassName` per-word styling | Inherits `Heading` dual-theme colors (`pieceClassName` adds dark-only metallic gradient) |

---

## 4. Seed Data Ready to Wire Up

User provided initial datasets in chat (to be placed in `src/lib/hostel-data.js` / Supabase tables when building Directory & FAQ sections):
- **`DIRECTORY_CONTACTS`:**
  - `ADMINISTRATION` (1): Warden — Dr. Rohit Kumar
  - `ATTENDANT` (4): Morning Attendant (Sumit Kumar), Day Reliever (Manoj Hooda), Night Attendant (J.P. Pandey), Night Reliever (Surender Sharma)
  - `MAINTENANCE` (7): Electrical Complaint Line, Electrician (Day), Electrician (Night), Plumber, Water Cooler Technician, Wi-Fi / CT Cable, Emergency / Monkey Control
  - `STUDENT_COUNCIL` (all 10 members from official 2026–27 notice — 4 shown initially + `More (6)` toggle): President (Mr. Dheeraj), Vice-President (Mr. Piyush), General Secretary (Mr. Jatin Gupta), Mess Secretary (Mr. Ayush Thakur), Cultural and Soft Skills Secretary (Mr. Lokesh Sharma), Sports Secretary (Mr. Harshit Yadav), Academic and Career Secretary (Mr. Kishlay), Technical Events Secretary (Mr. Pratyaksh Semwal), Environment and Sustainability Secretary (Mr. Harshit Kumar), Social Media Publication and Communications Secretary (Mr. Animesh Aggarwal)
- **`HOSTEL_FAQS` (4 items `f1`–`f4`):**
  - *Note on `f1`*: Original draft copy mentions `"the '+' icon in the bottom dock"` — update copy to match the `/feed` page's bottom-left upload button when building the FAQ section.

---

## 5. Cleanup Log

- Removed duplicate root `components/` (`components/otp-code.tsx` HTML file + `components/auth-card.tsx`), unused root `utils/supabase/`, and earlier `src/app/comonents/profileCard.tsx`. TypeScript (`npx tsc --noEmit`) now passes cleanly.
