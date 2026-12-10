---
name: gas-design-ix-button-states
description: Use for /gas-design-ix-button-states. Use when specifying every state of a button or control (default, hover, focus-visible, pressed, selected, disabled, loading, success) so none is missing in design or code.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# The full state matrix

## Required states

| State | Visual | Semantics |
|---|---|---|
| Default | Base style | Native `button` or proper role |
| Hover | Slight tint change | Pointer only; never the only cue |
| Focus-visible | Clear ring, 2 px or more, offset | Keyboard focus |
| Pressed (active) | Darker or slightly scaled down, immediate | |
| Selected / on | Filled or checked style | `aria-pressed` or `aria-selected` |
| Disabled | Reduced emphasis, still recognizable | `disabled`, or `aria-disabled` if it must stay focusable to explain why |
| Loading | Spinner plus label, stable width | `aria-busy="true"`, prevent double submit |
| Success / error (transient) | Check or error icon briefly | Announce via a live region |

## Workflow

1. Build a state matrix (variants by states) in the design file and in Storybook (`gas-design-ds-storybook`).
2. Implement states from attributes, not separate classes (`gas-design-tailwind-states-variants`).
3. Explain disabled: prefer an enabled button that shows validation over a disabled one with no reason.

## Pitfalls

- Hover designed, focus forgotten.
- Disabled buttons that look identical to enabled.
- Loading states that change width and shift layout.

## Checklist

- [ ] Matrix covers every variant by state
- [ ] Focus ring visible on all variants
- [ ] Disabled reason available
- [ ] Loading prevents duplicates and keeps size

## Sources

- WAI-ARIA APG, Button pattern: https://www.w3.org/WAI/ARIA/apg/patterns/button/
- HIG, Buttons: https://developer.apple.com/design/human-interface-guidelines/buttons
- WCAG 2.2 Understanding Focus Appearance: https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html
