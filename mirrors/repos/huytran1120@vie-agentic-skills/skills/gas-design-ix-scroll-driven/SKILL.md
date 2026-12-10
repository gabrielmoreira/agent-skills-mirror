---
name: gas-design-ix-scroll-driven
description: Use for /gas-design-ix-scroll-driven. Use when building scroll-linked effects (progress bars, reveal on scroll, parallax, pinned storytelling) with CSS scroll-driven animations, IntersectionObserver, or GSAP ScrollTrigger, without hurting readability.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Scroll-driven interaction

## Choose the tool

| Effect | Tool |
|---|---|
| Reading progress, simple parallax, reveal tied to position | CSS scroll-driven animations (`animation-timeline: scroll()` / `view()`) |
| Trigger once when visible (lazy load, fade in) | IntersectionObserver |
| Complex pinned sequences, scrubbing timelines | GSAP ScrollTrigger |
| 3D scenes driven by scroll | `gas-design-3d-scroll-scenes` |

```css
.progress { position: fixed; inset: 0 0 auto 0; height: 3px; transform-origin: left; background: var(--primary);
  animation: grow linear both; animation-timeline: scroll(root); }
@keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }

.reveal { animation: fade-up linear both; animation-timeline: view(); animation-range: entry 0% cover 30%; }
@media (prefers-reduced-motion: reduce) { .reveal, .progress { animation: none; } }
```

## Rules

- Never hijack the scroll speed or direction.
- Content must be readable without the effect (reduced motion, unsupported browsers).
- Animate transform and opacity only; keep main-thread work out of scroll handlers.

## Checklist

- [ ] Simplest tool chosen
- [ ] Content complete without animation
- [ ] No scroll-jacking
- [ ] Smooth on a mid-range phone

## Sources

- MDN, CSS scroll-driven animations: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations
- Chrome for Developers, scroll-driven animations: https://developer.chrome.com/docs/css-ui/scroll-driven-animations
- MDN, Intersection Observer API: https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API
- GSAP ScrollTrigger: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
