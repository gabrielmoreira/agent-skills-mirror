---
name: gas-design-tailwind-responsive
description: Use for /gas-design-tailwind-responsive. Use when making a Tailwind layout responsive with mobile-first breakpoints, container queries, fluid type and spacing, and reflow at 320 CSS pixels.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Responsive layouts in Tailwind

## Model

- Unprefixed utilities apply at every size. `md:` and up apply from that breakpoint upward. Design the narrow layout first.
- Use **container queries** for components that live in different widths (cards in a sidebar versus a main column). v4 supports them in core: `@container` on the parent, `@md:` on children.
- Use fluid sizes with `clamp()` for type and spacing that should scale smoothly (`gas-design-type-scale`).

```html
<div class="@container">
  <article class="grid gap-4 @md:grid-cols-[12rem_1fr]">
    <img class="aspect-video w-full rounded-lg object-cover @md:aspect-square" src="..." alt="..." />
    <div>
      <h3 class="text-lg font-semibold @lg:text-xl">Title</h3>
      <p class="text-muted-foreground">...</p>
    </div>
  </article>
</div>
```

## Workflow

1. List breakpoints where the content breaks, not device names. Add custom `--breakpoint-*` only where content demands.
2. Build the 320 px layout; WCAG reflow requires no two-dimensional scrolling at 320 CSS px for most content.
3. Add breakpoints that rearrange, not just resize.
4. Test at in-between widths and with 200% browser zoom.

## Pitfalls

- Desktop-first classes undone with `max-md:` everywhere.
- Viewport media queries for components that need container queries.
- Fixed heights that clip text when it wraps or zooms.

## Checklist

- [ ] Narrow layout designed first
- [ ] Container queries for reusable components
- [ ] Reflow at 320 px and 200% zoom verified
- [ ] No fixed heights on text containers

## Sources

- Tailwind responsive design: https://tailwindcss.com/docs/responsive-design
- MDN, container queries: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_size_and_style_queries
- WCAG 2.2 Understanding Reflow: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
