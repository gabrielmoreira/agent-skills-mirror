---
name: gas-design-contrast
description: Use for /gas-design-contrast. Use when checking or fixing color contrast for text, icons, focus rings, and UI components against WCAG 2.2 thresholds in light and dark themes.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Contrast that passes and reads

## WCAG 2.2 thresholds (level AA)

| Content | Minimum ratio |
|---|---|
| Body text | 4.5:1 |
| Large text (about 24 px regular, or 18.66 px bold and up) | 3:1 |
| UI components and meaningful graphics (borders of inputs, icons, chart lines) | 3:1 against adjacent colors |
| Focus indicators | Visible and with sufficient contrast (see Focus Appearance) |

Level AAA raises text to 7:1 and 4.5:1.

## Workflow

1. List every foreground and background pair from the tokens, including hover, disabled-adjacent, placeholder, and text on images.
2. Measure with a tool that computes the WCAG ratio. Record the ratio next to the token pair.
3. Fix by moving lightness, not hue. Keep the brand hue and darken or lighten.
4. For text on images or video, add a scrim or solid backing and measure against the worst region.
5. Repeat for dark theme and high-contrast modes.

## Notes

- Disabled controls are exempt from contrast requirements, but people still need to see that the control exists.
- Placeholder text that carries information must meet 4.5:1, or better, move it to a label.
- Thin font weights reduce real legibility even when the ratio passes.

## Checklist

- [ ] Every token pair measured and recorded
- [ ] Text 4.5:1, large text and UI parts 3:1
- [ ] Focus ring contrast verified on every surface
- [ ] Text over imagery has a backing

## Sources

- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Understanding Contrast (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- Understanding Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
