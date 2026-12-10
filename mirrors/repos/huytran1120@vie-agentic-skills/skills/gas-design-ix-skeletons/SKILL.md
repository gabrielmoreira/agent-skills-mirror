---
name: gas-design-ix-skeletons
description: Use for /gas-design-ix-skeletons. Use when choosing between skeleton screens, spinners, and progress bars, and building skeletons that match the final layout and avoid layout shift.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Skeleton screens

## When to use what

| Situation | Indicator |
|---|---|
| Full content region loading, 1 to 10 s | Skeleton |
| Small inline action under 10 s | Spinner in place |
| Known duration or steps | Determinate progress bar |
| Over 10 s | Progress with estimate and cancel |

## Building good skeletons

1. Mirror the final layout: same heights, widths, and gaps, so the swap causes no layout shift (CLS).
2. Use neutral blocks at low contrast; a subtle shimmer or pulse is optional, and should stop under reduced motion.
3. Do not skeletonize static chrome that is already available (headings, nav).
4. Mark the region `aria-busy="true"`, and give assistive tech one "Loading" message, not dozens of empty blocks.

```tsx
<ul aria-busy="true" aria-label="Loading orders">
  {Array.from({ length: 6 }).map((_, i) => (
    <li key={i} className="flex h-14 items-center gap-3">
      <div className="size-9 rounded-full bg-muted motion-safe:animate-pulse" />
      <div className="h-3 w-40 rounded bg-muted motion-safe:animate-pulse" />
    </li>
  ))}
</ul>
```

## Checklist

- [ ] Indicator chosen by duration
- [ ] Skeleton matches final dimensions, CLS near zero
- [ ] Pulse disabled under reduced motion
- [ ] One accessible loading announcement

## Sources

- Nielsen Norman Group, Skeleton Screens 101: https://www.nngroup.com/articles/skeleton-screens/
- web.dev, Cumulative Layout Shift: https://web.dev/articles/cls
