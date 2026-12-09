---
name: "DawaCheck Clinical Clarity"
description: "A calm, trustworthy clinical design system for DawaCheck, an AI Pharmacist web application that verifies medicine strips for purpose, authenticity, expiry, and dosage."
---

## Overview

DawaCheck is an AI Pharmacist web application built for everyday patients, caregivers, and families checking household medicines or new pharmacy purchases. The interface conveys calm clinical authority and immediate clarity—never alarmist, never cluttered. It pairs generous breathing room with high-contrast verification states so a user holding a medicine strip can tell in seconds what the medicine is for, whether it is authentic, whether it is safe to take before its expiry date, and what the correct dose is.

The visual language blends **Minimalism** with **Tonal Layering**: crisp white and soft periwinkle-tinted surfaces, deep ocean blue primary actions, rounded pill buttons, and tabular monospace batch metadata.

## Colors

The palette anchors on a deep ocean blue primary (`#004369` / `#005B8D`) for clinical trust, paired with a soft periwinkle secondary (`#5D5B7D` / `#DAD6FE`) for AI pharmacist insights and supportive surfaces. Semantic status colors (`success`, `warning`, `error`) are strictly reserved for verification outcomes (Authentic/Valid, Caution/Check Dose, and Counterfeit/Expired) and are always paired with an icon and text label.

```yaml
colors:
  success: "#136F4A"
  on-success: "#FFFFFF"
  success-container: "#D8F5E5"
  on-success-container: "#09422A"
  warning: "#8C4A00"
  on-warning: "#FFFFFF"
  warning-container: "#FFE8CC"
  on-warning-container: "#542B00"
  light:
    primary: "#004369"
    on-primary: "#FFFFFF"
    primary-container: "#005B8D"
    on-primary-container: "#A1D1FF"
    secondary: "#5D5B7D"
    on-secondary: "#FFFFFF"
    secondary-container: "#DAD6FE"
    on-secondary-container: "#5E5B7E"
    tertiary: "#633300"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#844703"
    on-tertiary-container: "#FFBF8D"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF8FF"
    on-background: "#191B23"
    surface: "#FAF8FF"
    surface-dim: "#D8D9E5"
    surface-bright: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F3FE"
    surface-container: "#ECEDF9"
    surface-container-high: "#E7E7F3"
    surface-container-highest: "#E1E2ED"
    on-surface: "#191B23"
    surface-variant: "#DDE3EC"
    on-surface-variant: "#41474F"
    outline: "#717880"
    outline-variant: "#C0C7D0"
    inverse-surface: "#2E3039"
    inverse-on-surface: "#EFF0FC"
    inverse-primary: "#95CCFF"
  dark:
    primary: "#95CCFF"
    on-primary: "#003352"
    primary-container: "#005B8D"
    on-primary-container: "#A1D1FF"
    secondary: "#C6C2EA"
    on-secondary: "#2F2D4C"
    secondary-container: "#4A4869"
    on-secondary-container: "#BCB8DF"
    tertiary: "#FFB77C"
    on-tertiary: "#4D2600"
    tertiary-container: "#844703"
    on-tertiary-container: "#FFBF8D"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#11131B"
    on-background: "#E1E2ED"
    surface: "#11131B"
    surface-dim: "#11131B"
    surface-bright: "#363942"
    surface-container-lowest: "#0B0E16"
    surface-container-low: "#191B23"
    surface-container: "#1D1F28"
    surface-container-high: "#272A32"
    surface-container-highest: "#32343D"
    on-surface: "#E1E2ED"
    surface-variant: "#41474F"
    on-surface-variant: "#C0C7D0"
    outline: "#8B919A"
    outline-variant: "#41474F"
    inverse-surface: "#E1E2ED"
    inverse-on-surface: "#2E3039"
    inverse-primary: "#156395"
```

## Typography

DawaCheck pairs **Nunito** for approachable, high-legibility headlines with **Lato** for clear instructional body copy and **Source Code Pro** for batch numbers, expiry stamps, and chemical strengths. Every display and headline level above `32px` defines a `-mobile` counterpart for compact phone viewports.

```yaml
typography:
  display-md:
    fontFamily: "Nunito"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Nunito"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Nunito"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Nunito"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Nunito"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Nunito"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Nunito"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Lato"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Lato"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0.1px
  body-md:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.15px
  label-lg:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Lato"
    fontSize: 11px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop (PC) uses a **12-column Fixed-Max-Width Grid** (`max-w-6xl`, centered with `24px` page margins) supporting a split scan workspace: the camera/upload dropzone and sample strip selector sit on the left, while the 4-pillar AI Pharmacist safety summary sits on the right. Mobile (`390px`) stacks into a single-column flow with `16px` horizontal padding, putting the camera/upload action immediately above the fold and keeping secondary details in scannable cards.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layering** combined with **Low-Contrast Outlines** (`1px` `outline-variant`) rather than heavy drop shadows. The page canvas sits on `surface` (`#FAF8FF`), primary cards sit on `surface-container-lowest` (`#FFFFFF`), and secondary metadata trays sit on `surface-container-low` (`#F2F3FE`). Interactive scan dropzones use a subtle dashed `outline` border that shifts to `primary` on hover or drag-over.

## Shapes

The shape language pairs friendly, approachable pill actions with structured clinical cards:
- Primary CTAs, filter chips, and verification status pills use `rounded-full`.
- Verification result cards, scan dropzones, and medicine strip previews use `rounded-lg` (`12px`).
- Nested inner badges and batch code trays step down to `rounded-md` (`8px`) or `rounded-sm` (`4px`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, calm, and reassuring. Button states and tab switches respond in `120ms`; analysis overlays and result cards enter with a smooth deceleration curve in `240ms`. No decorative looping animations are used, and `prefers-reduced-motion` is respected.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Calm, clinical, plain-spoken. Explain medical uses and dosage in everyday language ("Take 1 tablet every 12 hours after a meal") rather than dense Latin abbreviations.
- **Capitalisation:** Sentence case for headings, buttons, and status labels; uppercase only for official batch/lot codes (`BATCH: AX942B`) and chemical strength tags.
- **Terminology:** Always use "Medicine strip", "Authenticity", "Expiry status", and "Recommended dose". Never use jargon like "OCR confidence" in primary patient headings.
- **Action labels:** Verb-led outcomes (`Scan Medicine Strip`, `Upload Strip Photo`, `Try Sample Strip`, `Save to Medicine Cabinet`).
- **Numbers & dates:** Expiry dates use `MMM YYYY` (e.g., `EXP: OCT 2027`) in `tabular-nums` monospace.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
