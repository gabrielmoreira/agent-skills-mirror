---
name: gas-design-ds-tokens
description: Use for /gas-design-ds-tokens. Use when defining design tokens: primitive, semantic, and component tiers, naming conventions, the W3C Design Tokens Community Group format ($value, $type), and modes for themes.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Design tokens

Tokens are named design decisions (colors, sizes, durations) stored as data so every platform uses the same values.

## Tiers

| Tier | Example | Rule |
|---|---|---|
| Primitive (reference) | `color.blue.600 = oklch(0.52 0.2 260)` | Raw palette; never used directly in components |
| Semantic (system) | `color.action.primary = {color.blue.600}` | Purpose names; what components use |
| Component | `button.primary.bg = {color.action.primary}` | Only when a component needs its own override point |

## DTCG format

```json
{
  "color": {
    "blue": { "600": { "$type": "color", "$value": "#2f5bd3" } },
    "action": { "primary": { "$type": "color", "$value": "{color.blue.600}" } }
  },
  "space": { "4": { "$type": "dimension", "$value": "16px" } },
  "duration": { "fast": { "$type": "duration", "$value": "120ms" } }
}
```

## Rules

- Name by purpose at the semantic tier (`text.muted`, `surface.raised`), not by look (`gray-light`).
- Themes and modes (light, dark, brand B) change semantic values; components stay the same (`gas-design-ds-theming`).
- One source of truth, generated outputs (`gas-design-ds-token-pipeline`).

## Checklist

- [ ] Three tiers with clear rules
- [ ] Semantic names by purpose
- [ ] DTCG-compatible JSON source
- [ ] Modes defined at the semantic tier

## Sources

- Design Tokens Community Group, format specification: https://www.designtokens.org/tr/drafts/format/
- W3C Design Tokens Community Group: https://www.w3.org/community/design-tokens/
- Material Design 3, Design tokens: https://m3.material.io/foundations/design-tokens/overview
