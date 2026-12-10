---
name: gas-design-spacing-system
description: Use for /gas-design-spacing-system. Use when defining a spacing scale (4 or 8 point base), applying consistent padding, gaps, and section rhythm, and using space instead of lines to group content.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Spacing systems

## Workflow

1. **Pick a base unit.** 4 px gives fine control for dense UI; build most decisions on multiples of 8.
2. **Define a short scale**, for example 4, 8, 12, 16, 24, 32, 48, 64, 96. Tokens: `space-1` to `space-9`, or Tailwind's `--spacing` multiplier.
3. **Assign by relationship:**
   - Inside a component (icon to label): 4 to 8.
   - Between related items (fields in a group): 12 to 16.
   - Between groups: 24 to 32.
   - Between page sections: 48 to 96.
4. **Inner is smaller than outer.** Space inside a group is less than space between groups, so grouping reads without borders (`gas-design-gestalt`).
5. Use `gap` in flex and grid instead of margins on children.
6. Fluid section spacing with `clamp()` for large screens (`gas-design-type-scale`).

## Pitfalls

- Values like 13, 18, and 22 px scattered through the code.
- Equal space everywhere, which flattens grouping.
- Margins on reusable components that fight the parent layout.

## Checklist

- [ ] Scale defined as tokens
- [ ] Inner spacing smaller than outer spacing
- [ ] Layout spacing via gap, not child margins
- [ ] No off-scale values in components

## Sources

- Atlassian Design System, Spacing: https://atlassian.design/foundations/spacing
- Every Layout: https://every-layout.dev/
- Tailwind theme variables (spacing): https://tailwindcss.com/docs/theme
