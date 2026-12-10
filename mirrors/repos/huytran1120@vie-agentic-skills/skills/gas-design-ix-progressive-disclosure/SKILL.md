---
name: gas-design-ix-progressive-disclosure
description: Use for /gas-design-ix-progressive-disclosure. Use when a feature-rich screen overwhelms people and you need progressive and staged disclosure: primary options first, advanced options on request, with clear signifiers.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Progressive disclosure

Show the few options most people need; defer the rest to a secondary screen, an expander, or a later step.

## Workflow

1. **Split features** into primary (used by most, often) and secondary (rare or expert) using analytics or research.
2. **Make the path to secondary obvious**: "Advanced settings", "More filters", with a chevron and `aria-expanded`.
3. **Keep one level deep** where possible; multiple nested levels get lost.
4. **Staged disclosure** for sequential tasks is a wizard (`gas-design-ix-multistep`).
5. **Remember the choice**: if a user opens advanced options often, keep them open.

```html
<details>
  <summary>Advanced settings</summary>
  <!-- secondary options -->
</details>
```

## Pitfalls

- Hiding something most users need.
- Vague labels ("More") that do not say what is inside.

## Checklist

- [ ] Primary versus secondary split justified by data
- [ ] Clear labeled entry to secondary
- [ ] At most one or two levels

## Sources

- Nielsen Norman Group, Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure/
