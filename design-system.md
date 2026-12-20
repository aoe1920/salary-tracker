---
name: "Salary Tracker — Google Solid ReUI"
description: "Mobile-first shadcn/ReUI design system for shift and hourly income tracking with solid Google-inspired colors (Blue, Green, Yellow, Red), Light and Dark modes, crisp 1px hairline borders, and tabular-nums precision."
---

## Overview

Salary Tracker is a focused, mobile-first shift and hourly income tracking PWA built for part-time, hourly, and multi-workplace workers. Its interface pairs modern **shadcn/ui** and **ReUI** structure with a clean, solid **Google-inspired** color system: crisp 1px hairline borders, pill-rounded controls, solid high-contrast primary actions (no gradients), and zero visual clutter. Every screen prioritizes one-handed thumb ergonomics (375px–430px viewport shell) and immediate financial legibility, using strict `tabular-nums` alignment so currency (`đ`), hours (`h`), and time ranges (`17:00 – 20:00`) never wrap or shift.

## Colors

The palette pairs neutral **Google Gray** surfaces (`#F8F9FA` / `#FFFFFF` in Light mode, `#131314` / `#1E1F20` in Dark mode) with solid **Google Blue** (`#1A73E8` in Light, `#8AB4F8` in Dark) for primary actions, supported by **Google Green**, **Google Yellow**, and **Google Red** for semantic feedback and workplace tags.

- **Solid Primary Accent:** Solid Google Blue (`primary`) for primary CTAs, active tabs, and focus rings, paired with soft tinted `primary-container` badges—never gradients.
- **Hairline Borders (`outline-variant`):** Used for 1px structural separation on cards, inputs, and docks instead of heavy drop shadows.
- **Google Logo Workplace & Semantic Accents:** `workplace-sky` (Blue), `workplace-emerald` (Green), `workplace-amber` (Yellow), and `workplace-violet` (Red) distinguish workplaces at a glance.

```yaml
colors:
  success: "#1E8E3E"
  warning: "#B06000"
  workplace-sky: "#1A73E8"
  workplace-amber: "#F9AB00"
  workplace-emerald: "#1E8E3E"
  workplace-violet: "#D93025"
  light:
    primary: "#1A73E8"
    on-primary: "#FFFFFF"
    primary-container: "#D2E3FC"
    on-primary-container: "#174EA6"
    secondary: "#1E8E3E"
    on-secondary: "#101010"
    secondary-container: "#CEEAD6"
    on-secondary-container: "#0D652D"
    tertiary: "#E37400"
    on-tertiary: "#2B2B2B"
    tertiary-container: "#FEF7E0"
    on-tertiary-container: "#AB5E00"
    error: "#D93025"
    on-error: "#FFFFFF"
    error-container: "#FAD2CF"
    on-error-container: "#A50E0E"
    background: "#F8F9FA"
    on-background: "#202124"
    surface: "#F8F9FA"
    surface-dim: "#E8EAED"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F3F4"
    surface-container: "#E8EAED"
    surface-container-high: "#DADCE0"
    surface-container-highest: "#BDC1C6"
    on-surface: "#202124"
    surface-variant: "#E8EAED"
    on-surface-variant: "#5F6368"
    outline: "#80868B"
    outline-variant: "#DADCE0"
    inverse-surface: "#202124"
    inverse-on-surface: "#F8F9FA"
    inverse-primary: "#8AB4F8"
    shadow: "#202124"
    scrim: "#202124"
  dark:
    primary: "#8AB4F8"
    on-primary: "#041E49"
    primary-container: "#174EA6"
    on-primary-container: "#D2E3FC"
    secondary: "#81C995"
    on-secondary: "#072711"
    secondary-container: "#0D652D"
    on-secondary-container: "#CEEAD6"
    tertiary: "#FDD663"
    on-tertiary: "#2B1700"
    tertiary-container: "#5C3400"
    on-tertiary-container: "#FEF7E0"
    error: "#F28B82"
    on-error: "#601410"
    error-container: "#8C1D18"
    on-error-container: "#F9DEDC"
    background: "#131314"
    on-background: "#E3E3E3"
    surface: "#131314"
    surface-dim: "#131314"
    surface-bright: "#28292C"
    surface-container-lowest: "#1A1B1E"
    surface-container-low: "#1E1F20"
    surface-container: "#28292C"
    surface-container-high: "#333538"
    surface-container-highest: "#444746"
    on-surface: "#E3E3E3"
    surface-variant: "#444746"
    on-surface-variant: "#B0B5BD"
    outline: "#8E918F"
    outline-variant: "#3C4043"
    inverse-surface: "#E3E3E3"
    inverse-on-surface: "#1F1F1F"
    inverse-primary: "#1A73E8"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

A three-role technical font stack pairs **Wix Madefor Display** for crisp KPI totals and section headings with **Instrument Sans** for dense UI labels and controls, and **Source Code Pro** for timestamps, rates, and raw numeric codes. All currency (`đ`), duration (`Xh YYm`), and shift time ranges (`17:00 – 20:00`) MUST apply `tabular-nums` (`font-variant-numeric: tabular-nums`) so columns and badges align without wrapping or horizontal jitter.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.35px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: -0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0px
```

## Layout & Spacing

Built mobile-first for **375px–430px** viewports, centered inside a max-width `430px` mobile shell on desktop screens. Uses a strict **4px / 8px** spacing rhythm with `16px` page gutters, `12px` card padding, and generous bottom clearance (`96px`) so content scrolls cleanly above the floating 5-action bottom dock and device safe-area inset. Interactive targets maintain a minimum `44px` touch height for one-handed thumb use.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 20px
  page-margin: 16px
  dock-clearance: 96px
```

## Elevation & Depth

Hierarchy relies on **tonal surface stepping** and **crisp 1px hairline borders** (`border-light-outline-variant/60 dark:border-dark-outline-variant/60`) rather than heavy drop shadows. Primary cards sit on `surface-container-lowest` (`#FFFFFF` in Light, `#0E0E0E` / `#1C1B1C` in Dark) against a subtle `surface` canvas. Only the floating bottom dock and modal bottom sheets use subtle ambient elevation (`shadow-sm` / `shadow-lg`) to separate from scrolling content.

## Shapes

Concentric border radii ensure nested elements feel cohesive: outer cards and bottom sheets use `rounded-lg` (`16px`) or `rounded-xl` (`24px`), inner controls and badges step down to `rounded-DEFAULT` (`10px`) or `rounded-sm` (`6px`), and pills/dock CTAs use `rounded-full`.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, tactile, and understated. Button presses and theme switches respond within `100ms`, while bottom sheets and modals slide up with a smooth deceleration curve (`240ms`). No decorative loops or layout-thrashing animations; all transitions animate `transform`, `opacity`, and `color` only.

```yaml
motion:
  state-change:
    duration: 100ms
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

Copy is direct, numeric, and scannable:
- **Tone:** Crisp, matter-of-fact, utility-first. Avoids motivational fluff.
- **Formatting:** Currency always uses dot thousands separators with trailing `đ` (e.g., `1.450.000đ` or `35.000đ/h`). Hours use `Xh YYm` (e.g., `24h 30m`) or decimal `4.5h` in compact pills. Time ranges use 24-hour `HH:MM – HH:MM` with an en-dash (`17:00 – 20:00`).
- **Action labels:** Concise verb-object phrases (`Add Shift`, `Save Shift`, `Export CSV`, `Undo`).
- **Empty & Undo states:** Clear single-line prompts with one primary action (`No shifts logged this week` + `Add your first shift`), and destructive actions always trigger a toast with an `Undo` action.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
