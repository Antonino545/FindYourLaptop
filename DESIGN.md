# Design — FindYourLaptop

A locked design system for this app. Every page redesign reads this file before
emitting code. Do not regenerate per page — extend or amend this file when the
system needs to grow.

## Genre
modern-minimal

## Macrostructure family
- Marketing/Search Wizard: Marquee Hero (centered layout, title left / search modes right)
- Results:                 Workbench (clean structural card grid, no shadows)
- Content / Modals:        Long Document (asymmetric text layout, clean margins)

## Theme
- `--color-paper`   oklch(98.5% 0.004 250)
- `--color-paper-2` oklch(96% 0.005 250)
- `--color-ink`     oklch(24% 0.02 258)
- `--color-ink-2`   oklch(34% 0.018 257)
- `--color-rule`    oklch(91% 0.008 250)
- `--color-accent`  oklch(58% 0.20 256)
- `--color-focus`   oklch(58% 0.20 256)

## Typography
- Display: Space Grotesk, weight 600, style normal
- Body:    Inter, weight 400
- Mono:    JetBrains Mono, weight 400
- Display tracking: -0.02em
- Type scale anchor: --text-2xl = clamp(2.5rem, 5vw + 0.5rem, 4.75rem)

## Spacing
4-point named scale. The values are in `index.css`. Pages must use named
tokens (`var(--space-md)`), never raw values.

## Motion
- Easings: cubic-bezier(0.16, 1, 0.3, 1) named `--ease-out`
- Reveal pattern: fade only

## Microinteractions stance
- silent success / celebratory toasts: never
- hover delay 800 ms · focus delay 0 ms

## CTA voice
- Primary CTA: Solid cobalt background, 6px border radius, white text.
- Secondary CTA: Outline border, 6px border radius, ink text.

## What pages MUST share
- The wordmark / logotype.
- The accent colour and its placement (≤ 5 % per viewport).
- The display + body fonts.
- The CTA voice (button shape, border-radius, padding rhythm).
- Section heading rhythm.
