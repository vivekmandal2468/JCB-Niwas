---
version: alpha
name: Syed Subhan
description: "Dark monochrome interface measured from syedsubhan.in: Inter type, tonal surfaces and pill-shaped controls."
colors:
  background: "#000000"
  surface: "#000000"
  on-surface: "#A1A1A1"
  on-background: "#A1A1A1"
  on-surface-strong: "#FFFFFF"
  on-surface-variant: "#FAFAFA"
  surface-container-low: "#171717"
  overlay: "#FFFFFF1F"
  overlay-strong: "#FFFFFF33"
  outline: "#0000000D"
  primary: "#FFFFFF"
  on-primary: "#000000"
  secondary: "#C084FC"
typography:
  headline-display:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.25
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.57
  body-lg:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.41
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.57
  headline-display-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.25
rounded:
  sm: 2px
  md: 5px
  lg: 22px
  full: 9999px
spacing:
  xs: 4px
  sm: 6px
  md: 12px
  lg: 24px
  xl: 48px
  gutter: 16px
  section: 48px
  container: 680px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: 20px
    padding: 0px
    height: 40px
  button-outline:
    backgroundColor: "{colors.surface-container-low}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label-md}"
    padding: 0px
    height: 40px
  button-ghost:
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: 0px
    padding: 0px
  link:
    textColor: "{colors.on-surface-variant}"
---

# Syed Subhan Design System

## Overview

Syed Subhan describes itself as: “Syed Subhan is a design engineer from India building interfaces, motion and component systems in the open. Creator of Amicro (2.7K+ GitHub stars, 5M+ views, Vercel OSS ’26) and Oxygen UI.” The interface is dark, built on **Near Black (#000000)** with **Gray (#A1A1A1)** text and almost no color: actions are carried by contrast, not hue.

Type is set in **Inter**. Headlines run large; body text is 14px. Depth comes from hairline borders and inset highlights rather than drop shadows. Controls are pill-shaped.

Measured from [syedsubhan.in](https://www.syedsubhan.in/) on December 9, 2026 at 1440×900 and 390×844 from 204 rendered elements. Values are computed styles from the live page, not the original source files.

## Colors

The palette has 11 roles.

- **Near Black (#000000):** Page background, seen 3 times. Token `background`.
- **Gray (#A1A1A1):** Primary text and headings, seen 49 times. Token `on-surface`.
- **White (#FFFFFF):** Headings and emphasis, seen 2 times. Token `on-surface-strong`, CSS `--tw-ring-offset-color`.
- **Snow (#FAFAFA):** Secondary text, seen 20 times. Token `on-surface-variant`.
- **Charcoal (#171717):** Raised areas one step from the page, seen 4 times. Token `surface-container-low`.
- **White 12% (#FFFFFF1F):** Translucent fill for cards and controls, seen 6 times. Token `overlay`.
- **White 20% (#FFFFFF33):** Stronger translucent fill, seen 4 times. Token `overlay-strong`.
- **Near Black 5% (#0000000D):** Borders and dividers, seen 1 time. Token `outline`.
- **White (#FFFFFF):** Primary buttons and calls to action, seen 6 times. Token `primary`, CSS `--tw-ring-offset-color`.
- **Near Black (#000000):** Text and icons on primary. Token `on-primary`.
- **Light Violet (#C084FC):** Accent in text, fills and borders, seen 3 times. Token `secondary`.

## Typography

**Inter** carries the whole interface. Fallback stack: `Inter, sans-serif`. Other loaded fonts: Caveat, JetBrains Mono.

- **headline-display:** Inter 32px at weight 700, line height 1.25 (24px on mobile). Page title (h1).
- **body-md:** Inter 14px at weight 400, line height 1.57. Body text.
- **body-lg:** Inter 17px at weight 600, line height 1.41. Lead paragraphs.
- **body-sm:** Inter 12px at weight 400, line height 1.5. Secondary and small text.
- **label-md:** Inter 15px at weight 400, line height 1.5. Buttons, navigation and labels.
- **label-sm:** Inter 14px at weight 500, line height 1.57. Small labels and badges.

## Layout

Spacing is mostly on a 4px grid (82% of measured values), with some off-grid steps. Match the measured scale rather than rounding everything.

- **Scale:** xs 4px, sm 6px, md 12px, lg 24px, xl 48px.
- **Sections:** 48px vertical padding between major sections.
- **Gaps:** 16px is the most common gap in flex and grid layouts.
- **Container:** content is capped at 680px.
- **Breakpoints:** 640px, 768px.

## Elevation & Depth

Depth comes mostly from hairline rings and inset highlights on tonal surfaces (#171717):

- `rgb(255, 255, 255) 0px 0px 0px 0px inset, rgba(255, 255, 255, 0.06) 0px 0px 0px 1px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px`

A few raised panels add a soft drop shadow: `rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(192, 132, 252, 0.8) 0px 0px 8px 0px`.

## Shapes

Interactive controls are pill-shaped. Measured radii, most used first:

- **full (9999px):** 68 elements.
- **md (5px):** 32 elements.
- **sm (2px):** 24 elements.
- **lg (22px):** 8 elements.

## Components

Measured from the rendered page. Token values reference the tokens above.

- **button-primary (“MENU CLOSE”):** #FFFFFF fill, #000000 text, 15px/400, 20px radius, padding 0px, shadow `rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.25) 0px 25px 50px -12px`.
- **button-outline (“Figma”):** #171717 fill, #FAFAFA text, 15px/400, 22% radius, padding 0px.
- **button-ghost (“from India”):** transparent fill, #A1A1A1 text, 14px/400, padding 0px.
- **link:** transparent fill, #FAFAFA text, padding 0px.

## Do's and Don'ts

- Do use #000000 for the page and lift surfaces in small steps: #171717.
- Do keep text in 3 levels: #A1A1A1, #FFFFFF, #FAFAFA.
- Do let contrast carry emphasis; primary actions use #FFFFFF on #000000.
- Do reuse the measured spacing steps (6px, 12px, 24px).
- Do make buttons and chips fully rounded (9999px); most other elements use 5px corners.
- Don't use heavy drop shadows; keep depth to hairline rings and tonal surfaces.
- Don't introduce new font families beyond Inter.
- Don't add saturated accent colors; the measured palette is almost entirely neutral.
- Don't make interface transitions slower than 0.5s.

## Motion

Interface transitions are quick: 0.5s, 0.3s, 0.15s, 0.2s. Longer ambient animations run 0.8s, 2s.

- **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)`, `cubic-bezier(0.4, 0, 0.2, 1)`, `ease-out`.
- **Reduced motion:** the page responds to `prefers-reduced-motion`.

Generated by [Sitepeel](https://sitepeel.dev/design-md/syedsubhan.in/), the free DESIGN.md generator (engine 2026.10.29+f0c146f7cdfd).
