---
name: gas-design-art-brutalism
description: Use for /gas-design-art-brutalism. Use when a brand wants a brutalist or anti-design web look: raw HTML aesthetics, exposed structure, system fonts, hard borders, and loud type, while keeping usability and accessibility intact.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Brutalist web design

Named after Brutalist architecture (raw concrete, exposed structure), web brutalism exposes the medium: raw HTML, visible grids, default-like fonts, hard edges.

## Two strands

- **Honest brutalism** (as in brutalist-web.design): content first, readable text, real links that look like links, fast pages, no decoration that hides function.
- **Aesthetic brutalism**: deliberate rawness, clashing type, heavy borders, monospace, flat saturated color.

## Rules that keep it usable

- Links are underlined and visited links look different.
- Buttons look like buttons (hard borders are fine).
- Contrast still meets WCAG (`gas-design-contrast`).
- Layout is raw, not broken: reflow and keyboard work.

```css
:root { --ink: #000; --paper: #fff; --hot: #ff3b00; }
body { font: 16px/1.5 ui-monospace, Menlo, monospace; background: var(--paper); color: var(--ink); }
a { color: inherit; text-decoration-thickness: 2px; }
.card { border: 3px solid var(--ink); box-shadow: 6px 6px 0 var(--ink); }
button:active { transform: translate(3px, 3px); box-shadow: 3px 3px 0 var(--ink); }
```

## Checklist

- [ ] Strand chosen (honest or aesthetic)
- [ ] Links and buttons unmistakable
- [ ] Contrast and reflow pass

## Sources

- Brutalist Web Design guidelines: https://brutalist-web.design/
- Tate, Brutalism: https://www.tate.org.uk/art/art-terms/b/brutalism
- Brutalist architecture: https://en.wikipedia.org/wiki/Brutalist_architecture
