---
version: alpha
name: Motion Brew
description: "Light interface measured from motion-brew.com: Geist type, vivid yellow accents, tonal surfaces and 3px corners."
colors:
  background: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#161513"
  on-background: "#161513"
  on-surface-variant: "#242423"
  on-surface-muted: "#57544D"
  on-surface-subtle: "#9F9FA9"
  surface-container-low: "#F5F5F5"
  surface-container: "#F6EFE9"
  surface-container-high: "#DCDCDA"
  overlay: "#2424230F"
  overlay-strong: "#1615130F"
  primary: "#FFDD00"
  on-primary: "#000000"
  secondary: "#E5484D"
typography:
  headline-display:
    fontFamily: Geist
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: -0.025em
  body-md:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  body-lg:
    fontFamily: Geist
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.56
    letterSpacing: -0.025em
  body-sm:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.33
  label-lg:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.5
  label-sm:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.33
rounded:
  xs: 3px
  sm: 6px
  md: 8px
  lg: 16px
  xl: 64px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 24px
  gutter: 8px
  section: 200px
  margin: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    padding: 0px 6px
    height: 48px
  button-outline:
    backgroundColor: "{colors.surface-container-low}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-md}"
    padding: 0px 12px
    height: 32px
  button-secondary:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.background}"
    typography: "{typography.label-lg}"
    padding: 0px 16px 0px 20px
    height: 48px
  button-ghost:
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label-sm}"
    padding: 0px 12px
  link:
    textColor: "{colors.on-surface}"
---

# Motion Brew Design System

## Overview

Motion Brew describes itself as: “100 free animated React components for Tailwind CSS v4, built with Motion and GSAP. Copy one file, or let Claude Code, Cursor or Codex add them through MCP.” The interface is light, built on **White (#FFFFFF)** with **Charcoal (#161513)** text, and **Vivid Yellow (#FFDD00)** as the main accent.

Type is set in **Geist**. Headlines run large with tight negative tracking; body text is 14px. Depth comes from hairline borders and inset highlights rather than drop shadows. Corners are mostly 3px.

Measured from [motion-brew.com](https://motion-brew.com/) on December 5, 2026 at 1440×900 and 390×844 from 435 rendered elements. Values are computed styles from the live page, not the original source files.

## Colors

The palette has 13 roles.

- **White (#FFFFFF):** Page background, seen 10 times. Token `background`, CSS `--tw-ring-offset-color`.
- **Charcoal (#161513):** Primary text and headings, seen 34 times. Token `on-surface`, CSS `--ink`.
- **Charcoal (#242423):** Secondary text, seen 13 times. Token `on-surface-variant`.
- **Warm Slate (#57544D):** Muted text and metadata, seen 10 times. Token `on-surface-muted`, CSS `--ink-2`.
- **Cool Gray (#9F9FA9):** Subtle text and placeholders, seen 9 times. Token `on-surface-subtle`.
- **Snow (#F5F5F5):** Raised areas one step from the page, seen 42 times. Token `surface-container-low`, CSS `--tile`.
- **Warm Mist (#F6EFE9):** Cards and panels, seen 1 time. Token `surface-container`.
- **Silver (#DCDCDA):** Hover and pressed fills, seen 13 times. Token `surface-container-high`.
- **Charcoal 6% (#2424230F):** Translucent fill for cards and controls, seen 37 times. Token `overlay`.
- **Charcoal 6% (#1615130F):** Stronger translucent fill, seen 4 times. Token `overlay-strong`.
- **Vivid Yellow (#FFDD00):** Primary buttons and calls to action, seen 1 time. Token `primary`.
- **Near Black (#000000):** Text and icons on primary. Token `on-primary`.
- **Red (#E5484D):** Accent, seen 1 time. Token `secondary`.

## Typography

**Geist** carries the whole interface. Fallback stack: `Geist, ui-sans-serif, system-ui, sans-serif`. Other loaded fonts: Geist Mono.

- **headline-display:** Geist 32px at weight 600, line height 1.5, tracking -0.025em. Page title (h1).
- **headline-lg:** Geist 24px at weight 600, line height 1.5, tracking -0.025em. Section headings (h2).
- **body-md:** Geist 14px at weight 400, line height 1.43. Body text.
- **body-lg:** Geist 18px at weight 600, line height 1.56, tracking -0.025em. Lead paragraphs.
- **body-sm:** Geist 12px at weight 400, line height 1.33. Secondary and small text.
- **label-lg:** Geist 16px at weight 400, line height 1.5. Large buttons and tabs.
- **label-md:** Geist 14px at weight 500, line height 1.5. Buttons, navigation and labels.
- **label-sm:** Geist 12px at weight 500, line height 1.33. Small labels and badges.

## Layout

Spacing does not follow a strict grid: 67% of measured values are multiples of 4px, so match the measured steps rather than rounding to a grid.

- **Scale:** xs 4px, sm 8px, md 12px, lg 24px.
- **Sections:** 200px vertical padding between major sections.
- **Gaps:** 8px is the most common gap in flex and grid layouts.
- **Page margin:** 16px on each side of full-width sections.

## Elevation & Depth

Depth comes mostly from hairline rings and inset highlights on tonal surfaces (#F5F5F5 → #F6EFE9 → #DCDCDA):

- `rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(22, 21, 19, 0.08) 0px 0px 0px 1px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px`
- `rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(255, 255, 255) 0px 0px 0px 2px, rgba(0, 0, 0, 0) 0px 0px 0px 0px`

A few raised panels add a soft drop shadow: `rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.08) 0px 1px 2px 0px, rgba(0, 0, 0, 0.05) 0px 4px 10px 0px`.

## Shapes

Most elements use 3px corners. Measured radii, most used first:

- **xs (3px):** 132 elements.
- **md (8px):** 56 elements.
- **lg (16px):** 48 elements.
- **sm (6px):** 36 elements.
- **xl (64px):** 20 elements.

## Components

Measured from the rendered page. Token values reference the tokens above.

- **button-primary (“Buy me a coffee”):** #FFDD00 fill, #000000 text, 14px/500, 3.35544e+07px radius, padding 0px 6px, shadow `rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px`.
- **button-outline (“Cards 32”):** #F5F5F5 fill, #57544D text, 14px/500, 3.35544e+07px radius, padding 0px 12px.
- **button-secondary (“Browse components”):** #161513 fill, #FFFFFF text, 16px/500, 3.35544e+07px radius, padding 0px 16px 0px 20px.
- **button-ghost (“Week”):** transparent fill, #242423 text, 12px/500, 3.35544e+07px radius, padding 0px 12px.
- **link:** transparent fill, #161513 text, padding 0px.

## Do's and Don'ts

- Do use #FFFFFF for the page and lift surfaces in small steps: #F5F5F5, #F6EFE9, #DCDCDA.
- Do keep text in 4 levels: #161513, #242423, #57544D, #9F9FA9.
- Do reserve #FFDD00 for primary actions and key highlights.
- Do set headlines in Geist with tight tracking (-0.025em).
- Do reuse the measured spacing steps (8px, 12px, 24px).
- Do use 3px corners on most elements; larger surfaces also use 8px, 16px and 6px.
- Don't use #9F9FA9 for body text; it reaches 2.62:1 on #FFFFFF. Keep it for large text or metadata.
- Don't use heavy drop shadows; keep depth to hairline rings and tonal surfaces.
- Don't introduce new font families beyond Geist.
- Don't use #FFDD00 for large backgrounds or body text.
- Don't make interface transitions slower than 0.3s.

## Motion

Interface transitions are quick: 0.15s, 0.2s, 0.3s. Longer ambient animations run 6s.

- **Easing:** `cubic-bezier(0.4, 0, 0.2, 1)`, `cubic-bezier(0.22, 1, 0.36, 1)`, `linear`.
- **Reduced motion:** the page responds to `prefers-reduced-motion`.

Generated by [Sitepeel](https://sitepeel.dev/design-md/motion-brew.com/), the free DESIGN.md generator (engine 2026.10.29+f0c146f7cdfd).
