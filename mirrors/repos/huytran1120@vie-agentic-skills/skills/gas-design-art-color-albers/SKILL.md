---
name: gas-design-art-color-albers
description: Use for /gas-design-art-color-albers. Use when color in a UI looks wrong in context: Josef Albers's relativity of color (simultaneous contrast, one color looking like two, two looking like one) applied to palettes, surfaces, and dark mode.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Color relativity (Albers)

Josef Albers's Interaction of Color showed that color is perceived relative to its surroundings.

## Effects to know

- **Simultaneous contrast**: a gray looks warmer on blue and cooler on orange; a mid tone looks lighter on dark and darker on light.
- **One color as two**: the same swatch on two backgrounds reads as two different colors.
- **Two colors as one**: different swatches can match on chosen backgrounds.
- **Vibrating boundaries**: saturated complements of similar lightness buzz at their edge.

## In interfaces

- Judge brand colors on the real surfaces (light, dark, cards), not on a white artboard.
- In dark mode, accents look more saturated; reduce chroma (`gas-design-dark-theme`).
- Avoid text in saturated complementary colors of similar lightness (red on green).
- Neutral grays tinted toward the brand hue look more harmonious than pure grays.

## Exercise

Place the accent on each surface token and screenshot them side by side; adjust per theme until they read as the same color.

## Checklist

- [ ] Palette reviewed on real surfaces
- [ ] No vibrating text and background pairs
- [ ] Dark-mode accents adjusted

## Sources

- Josef Albers, Interaction of Color (Yale University Press): https://yalebooks.yale.edu/book/9780300179354/interaction-of-color/
- Adobe Spectrum, Color fundamentals: https://spectrum.adobe.com/page/color-fundamentals/
