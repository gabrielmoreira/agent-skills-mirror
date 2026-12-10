---
name: gas-design-ds-figma-handoff
description: Use for /gas-design-ds-figma-handoff. Use when moving designs from Figma to code: variables and styles mapped to tokens, components mapped to code components, Dev Mode inspection, naming parity, and avoiding pixel copying.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Figma to code handoff

## Workflow

1. **Variables to tokens**: Figma variables (color, number, string) with modes map to semantic tokens (`gas-design-ds-token-pipeline`).
2. **Components to components**: Figma component names and properties match code names and props (variant `Primary` is `variant="primary"`).
3. **Inspect intent, not pixels**: read spacing and type as tokens; a 15 px gap in the file probably means `space-4`. Ask when unclear.
4. **States and edge cases** must be in the file: hover, focus, error, empty, long text (`gas-design-ix-feedback-states`).
5. **Responsive behavior** described: auto layout settings map to flex and grid; note breakpoints.
6. **Dev Mode** for measurements, code snippets, and linking components to code.

## Pitfalls

- Copying absolute positions and hard-coded hex from the inspector.
- Designs without focus and error states.
- Different names in Figma and code.

## Checklist

- [ ] Variables mapped to tokens
- [ ] Component and prop names match
- [ ] States and responsive behavior specified
- [ ] No hard-coded values in implementation

## Sources

- Figma Dev Mode: https://www.figma.com/dev-mode/
- Figma, working with variables (plugin API): https://developers.figma.com/docs/plugins/working-with-variables/
