---
name: gas-design-color-theory
description: Use for /gas-design-color-theory. Use when building a product color system from color theory: hue relationships, value and saturation, the 60-30-10 balance, semantic roles, and color meaning across cultures.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Color theory for interfaces

## Ideas that matter in UI

- **Value (lightness) carries hierarchy and legibility.** Hue is secondary. Design in grayscale first; if the hierarchy works, color is a bonus.
- **Saturation draws attention.** Reserve the most saturated color for the primary action and key status.
- **Hue relationships** (analogous, complementary, triadic) help pick accents, but contrast and meaning decide.
- **Proportion:** a common balance is about 60% neutral surface, 30% secondary, 10% accent.
- **Context changes perception:** the same color looks different on light and dark surfaces (simultaneous contrast; see `gas-design-art-color-albers`).

## Workflow

1. Choose one brand hue and one neutral family (tinted slightly toward the brand hue).
2. Define semantic roles: primary, success, warning, danger, info, plus surface, text, border.
3. Build ramps for each role in a perceptual space (`gas-design-color-oklch`).
4. Assign steps to UI states (default, hover, pressed, subtle background).
5. Verify contrast for every text and UI pair (`gas-design-contrast`), and verify the design works for color vision deficiencies.

## Rules

- Never rely on color alone for meaning; add text, icons, or patterns.
- Red and green carry different meanings in different cultures and markets (for example stock price colors). Confirm with the audience.

## Checklist

- [ ] Hierarchy works in grayscale
- [ ] Semantic roles defined before hex values
- [ ] Accent reserved for primary action and key status
- [ ] Colorblind simulation reviewed

## Sources

- Adobe Spectrum, Color fundamentals: https://spectrum.adobe.com/page/color-fundamentals/
- Material Design 3, Color system: https://m3.material.io/styles/color/system/overview
- WCAG 2.2 Understanding Use of Color: https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
