---
name: gas-design-hcd-wcag
description: Use for /gas-design-hcd-wcag. Use when meeting WCAG 2.2 AA in a product: the POUR principles, the success criteria designers own (contrast, focus, target size, reflow, labels, errors), testing methods, and conformance notes.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# WCAG 2.2 for designers and front-end engineers

WCAG is organized under four principles: Perceivable, Operable, Understandable, Robust. Level AA is the common legal and policy target.

## Criteria designers most often own

| Area | Examples |
|---|---|
| Text alternatives | Alt text for informative images; decorative images marked decorative |
| Contrast | 4.5:1 text, 3:1 large text and UI components (`gas-design-contrast`) |
| Use of color | Never the only cue |
| Reflow and resize | Works at 320 CSS px and 200% text |
| Keyboard | All functionality; no traps (`gas-design-ix-keyboard`) |
| Focus | Visible; not obscured by sticky headers (2.4.11, new in 2.2) |
| Target size | At least 24 by 24 CSS px or spaced (2.5.8, new in 2.2) |
| Dragging | Single-pointer alternative (2.5.7, new in 2.2) |
| Labels and instructions | Visible labels; errors identified with suggestions |
| Consistent help | Help in the same place across pages (3.2.6, new in 2.2) |
| Redundant entry | Do not make people re-enter info in a flow (3.3.7, new in 2.2) |
| Accessible authentication | No cognitive tests like transcribing codes without alternatives (3.3.8, new in 2.2) |
| Motion | Pause, stop, hide for moving content; respect reduced motion |

## Testing

1. Automated checks (axe) in CI (`gas-design-ds-a11y-ci`); they find only part of the issues.
2. Keyboard-only pass.
3. Screen reader pass (`gas-design-hcd-screen-readers`).
4. Zoom and reflow pass.
5. Include disabled people in research.

## Checklist

- [ ] New 2.2 criteria checked
- [ ] Automated, keyboard, screen reader, and zoom passes done
- [ ] Issues tracked with criterion numbers

## Sources

- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C WAI, WCAG overview: https://www.w3.org/WAI/standards-guidelines/wcag/
- W3C WAI, Evaluating Accessibility: https://www.w3.org/WAI/test-evaluate/
- The A11Y Project checklist: https://www.a11yproject.com/checklist/
