---
name: gas-design-ds-audit
description: Use for /gas-design-ds-audit. Use when assessing an existing UI codebase for design-system health: inventory of colors, type sizes, spacing values, components and their variants, duplicates, and accessibility gaps, with a prioritized consolidation plan.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Design system audit

## Workflow

1. **Inventory values** from the code:

```bash
rg -o --no-filename '#[0-9a-fA-F]{3,8}\b' src | sort | uniq -c | sort -rn | head -40     # hex colors
rg -o --no-filename '\b(text|p[xytrbl]?|m[xytrbl]?|gap)-\[[^\]]+\]' src | sort | uniq -c | sort -rn  # Tailwind arbitrary values
rg -o --no-filename 'font-size:\s*[^;]+' src | sort | uniq -c | sort -rn
```

2. **Inventory components**: list every button, input, modal, and card implementation; count call sites; screenshot each variant.
3. **Find duplicates**: three buttons with nearly the same style; 27 grays.
4. **Check accessibility** of the core components (keyboard, focus, contrast, labels).
5. **Map to targets**: which values become tokens (`gas-design-ds-tokens`), which components become the canonical one.
6. **Plan**: highest-traffic components first; codemods or lint rules to migrate; deprecate the rest.

## Output

```text
colors: 64 unique hex values -> 22 tokens proposed
font sizes: 19 -> 8-step scale
buttons: 5 implementations, 312 call sites -> 1 Button with 4 variants
a11y: Modal lacks focus trap (2 implementations), Select not keyboard operable
```

## Checklist

- [ ] Values inventoried with counts
- [ ] Component implementations and call sites listed
- [ ] Accessibility gaps in core components found
- [ ] Prioritized migration plan

## Sources

- Brad Frost, Atomic Design (interface inventory): https://atomicdesign.bradfrost.com/
- Carbon Design System: https://carbondesignsystem.com/
