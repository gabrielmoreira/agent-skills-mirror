---
name: gas-design-apple-layout
description: Use for /gas-design-apple-layout. Use when laying out Apple-platform or Apple-style screens: safe areas, layout margins, readable width, size classes, adaptive layouts across iPhone, iPad, and Mac, and env(safe-area-inset-*) on the web.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Layout and safe areas

## Rules from the HIG

- Keep content and controls inside the **safe area**; extend backgrounds and full-bleed media edge to edge.
- Respect **layout margins** and keep text at a **readable width** on large screens.
- Adapt to **size classes** and window sizes instead of designing for one device. iPad and Mac windows resize.
- Group related items and use consistent spacing to show hierarchy; put the most important content at the top.
- Concentric shapes: inner corner radius = outer radius minus padding, so nested rounded shapes look harmonious.

## On the web

```css
.app-bar {
  padding-top: env(safe-area-inset-top);
  padding-left: max(1rem, env(safe-area-inset-left));
  padding-right: max(1rem, env(safe-area-inset-right));
}
.bottom-bar { padding-bottom: max(0.75rem, env(safe-area-inset-bottom)); }
```

Add `viewport-fit=cover` to the viewport meta tag so the insets apply.

```css
/* concentric corners */
.card { --r: 24px; --p: 12px; border-radius: var(--r); padding: var(--p); }
.card > img { border-radius: calc(var(--r) - var(--p)); }
```

## Checklist

- [ ] Controls inside safe areas, backgrounds full-bleed
- [ ] Readable line width on wide screens
- [ ] Layout tested in compact and regular widths, and resizing windows
- [ ] Nested corner radii concentric

## Sources

- HIG, Layout: https://developer.apple.com/design/human-interface-guidelines/layout
- MDN, env(): https://developer.mozilla.org/en-US/docs/Web/CSS/env
