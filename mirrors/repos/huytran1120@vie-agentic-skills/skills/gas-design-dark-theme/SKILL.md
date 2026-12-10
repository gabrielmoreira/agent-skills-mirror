---
name: gas-design-dark-theme
description: Use for /gas-design-dark-theme. Use when designing a dark theme as its own system: elevated surface tints, desaturated accents, text opacity levels, image handling, and contrast re-checks.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Designing a dark theme

Dark mode is not inverted light mode.

## Workflow

1. **Base surface**: very dark gray tinted toward the brand hue (for example oklch L 0.15 to 0.2), not pure black, unless you target OLED power savings deliberately.
2. **Elevation via tints**: each level up is slightly lighter (`gas-design-elevation-depth`).
3. **Text**: primary near-white but not pure white for long reading; secondary around 70% visual weight; check 4.5:1.
4. **Accents**: reduce chroma and raise lightness so saturated colors do not vibrate on dark surfaces.
5. **Images and illustrations**: reduce brightness slightly or provide dark variants; avoid white-background images in dark UI.
6. **Shadows**: barely visible; rely on borders and tints.
7. **Re-measure contrast** for every token pair (`gas-design-contrast`).

## Pitfalls

- Saturated brand blue on near-black that fails contrast or glows.
- Pure white body text on pure black causing halation for some readers.
- Forgetting charts, code blocks, and embedded third-party widgets.

## Checklist

- [ ] Surfaces tinted, elevation via lightness
- [ ] Accents desaturated for dark
- [ ] All pairs re-measured
- [ ] Images, charts, and embeds handled

## Sources

- HIG, Dark Mode: https://developer.apple.com/design/human-interface-guidelines/dark-mode
- Material Design 3, Color system: https://m3.material.io/styles/color/system/overview
- MDN, prefers-color-scheme: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme
