<p align="center">
  <a href="https://jcb-niwas.jcb-dtu.workers.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./public/JCB_Niwas_Logo.svg" />
      <img src="./public/icon-light.svg" alt="JCB Niwas Logo" width="64" height="64" />
    </picture>
  </a>
</p>

<h2 align="center">JCB Niwas — Sir J.C. Bose Hostel Portal, DTU</h2>

<p align="center">
  An independent, student-built hostel portal and issue-tracking platform for <strong>Sir Jagdish Chandra Bose (JCB) Hostel, Delhi Technological University (DTU)</strong>. Built with Next.js, Tailwind CSS v4, Motion, and Supabase to replace physical complaint registers with live photo tickets, repair timers, and instant hostel directories—deployed live on Cloudflare Workers.
</p>

<p align="center">
  🔗 <strong>Live Portal:</strong> <a href="https://jcb-niwas.jcb-dtu.workers.dev">jcb-niwas.jcb-dtu.workers.dev</a>
</p>

<p align="center">
  <a href="https://jcb-niwas.jcb-dtu.workers.dev">
    <img src="./docs/assets/jcb-banner.webp" alt="Sir Jagdish Chandra Bose Hostel, DTU" width="100%" />
  </a>
</p>

---

## 📌 Project Overview

- **Built** a full-stack hostel portal and maintenance issue feed focused on tactile micro-interactions and zero-clutter navigation.
- **Designed** a centered `680px` editorial system inspired by clean monochrome & soft-violet aesthetics, complete with interactive `PixelBlast` side backdrops on desktop and a gooey floating bottom dock.
- **Engineered** a cylindrical-roller issue feed featuring photo compression, slide-to-post compositing, live status timers, and 1-upvote-per-resident enforcement.
- **Implemented** `@dtu.ac.in` email verification with automatic roll-number/branch extraction, plus an allowlisted Admin & Super Admin access gate.
- **Developed** a resident verification loop where staff mark tickets resolved and ticket authors confirm closure or reopen incomplete work (up to 2 times, with 24h auto-close).
- **Created** an interactive footer with scroll-illuminated Sir J.C. Bose quotes, a `LiquidMetal` shader visitor counter, and a live IST clock.

This project wires Next.js 16 App Router, Motion animations, Supabase Row-Level Security, and Cloudflare Workers into a fast, mobile-first and desktop-ready hostel portal.

---

## ✨ Core Highlights

- **Home Directory (`/`):** Interactive 3D-tilt JCB Hostel banner, searchable/expandable grids for Student Council, Complaint Contacts, and Hostel Staff with quick-call modals, live Orbit community card, and spring-animated FAQs.
- **Live & Past Issue Feed (`/feed`):** Raise up to 2 issues per 24h with category, floor, exact spot, and compressed photo uploads; swipe announcement stacks, filter/sort by newest or upvotes, and verify repairs before closure.
- **Profile & Invites (`/profile`):** Room-number management, persistent Light/Dark/System theme sync with dynamic browser-chrome coloring, tactile UI sound toggle, developer feedback inbox, notification archive, and a 3D postage-stamp QR invite card.
- **Role-Based Admin Console (`/admin`):** Unified resident search (`MorphSearch`), live home directory editor, announcement publisher, flagged-post moderation, pre-approved admin allowlist, and hold-to-confirm destructive actions.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, React 19)
- **Styling:** Tailwind CSS v4
- **Animations & Smooth Scroll:** Motion (`motion/react`) & Lenis
- **UI & Shader Effects:** `@paper-design/shaders-react` (`LiquidMetal`), & `cuelume` sound cues
- **Backend, Auth & Storage:** Supabase (Auth, Postgres RLS, Storage)
- **Deployment & Edge:** Cloudflare Workers (`@opennextjs/cloudflare` & Wrangler)
- **Fonts:** Inter, JetBrains Mono, & Caveat
- **Icons:** Lucide React
- **Version Control:** Git & GitHub

---

## 🚀 Getting Started

```bash
git clone https://github.com/vivekmandal2468/JCB-Niwas.git
cd JCB-Niwas
npm install
```

Create a `.env.local` file with your Supabase project credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`), initialize the SQL schemas in `docs/sql/`, and start the dev server:

```bash
npm run dev
```

> **Note:** JCB Niwas is an independent, student-built utility for J.C. Bose Hostel residents and is not an official application of Delhi Technological University (DTU).

---

## 📱 Scan to Open

<p align="center">
  <a href="https://jcb-niwas.jcb-dtu.workers.dev">
    <img src="./docs/assets/jcb-qr-card.png" alt="QR Code for JCB Niwas Portal" width="180" height="180" />
  </a>
</p>

<p align="center">
  Scan to open <a href="https://jcb-niwas.jcb-dtu.workers.dev">jcb-niwas.jcb-dtu.workers.dev</a> on mobile
</p>
