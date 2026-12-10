---
name: bold-designs
description: >-
  Make AI-generated frontends distinctive instead of generic: bold-over-safe
  choices, intentional spacing rhythm, anti-uniform card grids, personality with
  clarity, and accessibility/performance non-negotiables. Use when redesigning
  boring UI, avoiding the "AI look," or reviewing interfaces for sameness.
  Reconstructed for Agent Dev Ops from the public Bold Designs principles
  (nielskaspers/bold-designs; upstream repo unavailable at ingest time).
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Bold designs

Boring is worse than slightly unconventional. Make visual choices with a point of view.

## Principles

1. **Bold over safe.** Commit to a direction (type, color, asymmetry). Soft defaults feel AI-made.
2. **Intentional over uniform.** Stop applying the same padding everywhere. Spacing must serve hierarchy.
3. **Personality over polish.** One unexpected element per section. Human brands beat sterile ones.
4. **Clarity over cleverness.** If users cannot act in 3 seconds, the design failed.
5. **Rhythm over repetition.** Tight here, generous there. Designs should feel like music, not a grid dump.

## Anti-generic rules (fix these)

- Identical rounded cards with the same icon treatment in a 3-column row
- Hero → features → testimonials cookie-cutter with no brand signal
- Uniform 24px/32px spacing on every block
- Everything centered and perfectly symmetrical when hierarchy needs a 60/40 split
- Inter/Roboto/Arial-only stacks with a single blue button
- Purple-indigo gradient "AI default" themes
- Animation on every element; animate only transform/opacity, short durations for feedback
- Invented logos, stats, or testimonials

## Typography

- Pair a distinctive display face with a readable body face
- Use size, weight, and tracking for hierarchy; do not rely on color alone
- Prefer fluid type (`clamp`) so loud headlines survive mobile

## Color

- One clear accent that earns its place; neutrals carry the rest
- Meet contrast requirements (WCAG AA+)
- Prefer tinted neutrals over pure `#fff` / `#000` unless the system demands it (e.g. TypeUI Bold)

## Layout

- Break the equal-card habit: mix image-forward, dark band, accent-border, and text-only blocks
- Use asymmetry where it clarifies the primary story
- One composition for the first viewport; not a dashboard

## Motion

- Prefer transform and opacity; avoid layout-thrashing properties
- Feedback motion ~150–200ms; section reveals can be slightly longer
- Always honor `prefers-reduced-motion`

## Accessibility and performance

- Labels, focus states, keyboard paths are mandatory
- Avoid CLS from late fonts/images; set dimensions; preload display fonts carefully
- Do not ship decorative motion that tanks INP/LCP

## Respect the project

Before applying this skill, read existing tokens, Tailwind theme, and component primitives. Extend them. Do not drop a second design system on top.

## Workflow

1. Name what feels generic in the current UI (list 3 concrete problems).
2. Pick one bold direction (type, color field, or composition).
3. Rebuild the hero as one composition.
4. Vary section rhythm; kill identical card rows.
5. Verify contrast, focus, mobile, and reduced motion.
