---
name: "TaskFlow — Design System"
description: "High-density, sharp-edged operational task management design system for multi-role enterprise teams."
---

## Overview

TaskFlow is an internal organizational task management system built for four distinct roles—Admin, Head, HOD, and Member—to assign, track, verify, and audit operational work. The visual direction pairs an ivory-neutral surface with deep crimson primary actions and royal blue accents, using sharp 4px geometry, crisp 1px borders, and zero drop shadows to keep dense tables, status badges, and workload charts immediately scannable.

## Colors

The palette uses a neutral ivory ground (`#F9F9F9`) and pure white elevated cards (`#FFFFFF`) so status colors and operational alerts stand out without visual noise. Deep crimson (`#760009` / `#991B1B`) anchors primary actions and active navigation states, while royal blue (`#1D4ED8`) handles secondary links and interactive highlights.

The five task statuses from the product specification are preserved as top-level semantic tokens across all screens and paired with readable text labels:
- **Assigned (`#64748b`):** Waiting for employee to open task.
- **In Progress (`#2563eb`):** Employee is executing task.
- **Under Review (`#a16207`):** Waiting for completion verification.
- **Reopened (`#9333ea`):** Requires employee correction.
- **Completed (`#15803d`):** Completion accepted.

```yaml
colors:
  status-assigned: "#64748b"
  status-in-progress: "#2563eb"
  status-under-review: "#a16207"
  status-reopened: "#9333ea"
  status-completed: "#15803d"
  border-subtle: "#E2E2E2"
  border-strong: "#C6C6C7"
  light:
    primary: "#760009"
    on-primary: "#FFFFFF"
    primary-container: "#991B1B"
    on-primary-container: "#FFAAA1"
    secondary: "#1D4ED8"
    on-secondary: "#FFFFFF"
    secondary-container: "#4069F2"
    on-secondary-container: "#FFFBFF"
    tertiary: "#003A5C"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#00527F"
    on-tertiary-container: "#8CC5F8"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F9F9F9"
    on-background: "#1A1C1C"
    surface: "#F9F9F9"
    surface-dim: "#DADADA"
    surface-bright: "#F9F9F9"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3F3"
    surface-container: "#EEEEEE"
    surface-container-high: "#E8E8E8"
    surface-container-highest: "#E2E2E2"
    on-surface: "#1A1C1C"
    surface-variant: "#FEDAD6"
    on-surface-variant: "#59413E"
    outline: "#8D706D"
    outline-variant: "#E1BFBB"
    inverse-surface: "#2F3131"
    inverse-on-surface: "#F0F1F1"
    inverse-primary: "#FFB4AC"
  dark:
    primary: "#FFB4AC"
    on-primary: "#690007"
    primary-container: "#991B1B"
    on-primary-container: "#FFAAA1"
    secondary: "#B7C4FF"
    on-secondary: "#002682"
    secondary-container: "#0040CB"
    on-secondary-container: "#B2C0FF"
    tertiary: "#94CCFF"
    on-tertiary: "#003352"
    tertiary-container: "#00527F"
    on-tertiary-container: "#8CC5F8"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#121414"
    on-background: "#E2E2E2"
    surface: "#121414"
    surface-dim: "#121414"
    surface-bright: "#38393A"
    surface-container-lowest: "#0C0F0F"
    surface-container-low: "#1A1C1C"
    surface-container: "#1E2020"
    surface-container-high: "#282A2B"
    surface-container-highest: "#333535"
    on-surface: "#E2E2E2"
    surface-variant: "#59413E"
    on-surface-variant: "#E1BFBB"
    outline: "#A88A86"
    outline-variant: "#59413E"
    inverse-surface: "#E2E2E2"
    inverse-on-surface: "#2F3131"
    inverse-primary: "#B02D29"
```

## Typography

**Mulish** provides crisp geometric structure for page titles, KPI numbers, and section headers. **Instrument Sans** handles all UI labels, form controls, and table cells with high legibility at compact sizes. **Source Code Pro** is reserved for Task IDs (`TSK-104`), Request IDs (`REQ-025`), and timestamps. Numeric metrics and table figures always use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Mulish"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Mulish"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Mulish"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Mulish"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Mulish"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
```

## Layout & Spacing

The application uses a compact, high-density 4px-base spacing scale (`12px` card padding, `16px` grid gutters, `24px` section rhythm). On desktop (`1280px+`), a collapsible left sidebar (`240px` expanded / `64px` collapsed) pairs with a sticky top header (`56px`) and a fluid 12-column main content area. On tablet (`768px`), KPI grids collapse to 2 columns and the sidebar collapses behind a toggle. On mobile (`390px`), the sidebar becomes a slide-over drawer with a persistent bottom navigation bar for primary destinations (`Home`, `My Tasks`, `Task Log`, `Alerts`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

TaskFlow uses **flat tonal layering with crisp 1px borders** (`border-border-subtle`) and zero drop shadows on cards, tables, or navigation panels. Visual hierarchy comes from stepping surface tones (`surface` `#F9F9F9` canvas behind `surface-container-lowest` `#FFFFFF` cards and `surface-container-low` `#F3F3F3` table headers).

## Shapes

Sharp 4px enterprise geometry keeps dense operational interfaces structured and disciplined. Cards, buttons, inputs, and table containers use `4px` (`rounded-sm` / `rounded`). Status badges and priority tags use `4px` or `9999px` (`rounded-full`) only for compact indicator pills.

```yaml
rounded:
  sm: 4px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and understated—interactive hover and focus states settle in `100ms`, while drawers and modals enter in `200ms` with ease-out deceleration. No decorative looping animations are used.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is direct, operational, and free of marketing fluff. Page titles, navigation items, and table headers use Title Case (`Task Log`, `Employee Management`, `Action Required`). Buttons use clear verb-noun labels (`Generate Task`, `View Task`, `Assign Employee`, `Submit Completion`). Dates follow `DD MMM YYYY` (`07 Dec 2026`), and company names appear in uppercase (`ABC INDUSTRIES`, `XYZ LIMITED`) as specified in the brief.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
