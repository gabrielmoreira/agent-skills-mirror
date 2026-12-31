# Worked example: a new "warning" tone for Button and Badge

Invented product, files and numbers.

## Card

"Add a warning tone to Button and Badge. Both themes." Write list: `tokens/`, `primitives/Button.tsx`,
`primitives/Badge.tsx`, `specimens/`, `docs/design.md`.

## 1. Tokens

| Token | Light | Dark |
|---|---|---|
| `--warning-bg` | `#FFF4D6` | `#3A2E0A` |
| `--warning-fg` | `#6B4A00` | `#FFD873` (then `#FFE9B0`) |

## 2. Contrast table (computed)

Surfaces: `--surface` is `#FFFFFF` light and `#1A1A1A` dark. `--surface-raised` is `#F2F2F2` light and `#6A6A6A` dark.

| Text token | On surface | Light | Dark | Pass (4.5:1) |
|---|---|---|---|---|
| `--warning-fg` | `--warning-bg` | 7.3 | 9.7 | yes |
| `--warning-fg` | `--surface` | 8.0 | 12.6 | yes |
| `--warning-fg` | `--surface-raised` | 7.2 | 3.9 | **no** |

Dark `--surface-raised` failed. Raised dark `--warning-fg` to `#FFE9B0`: 4.5 on `--surface-raised` and
11.1 on `--warning-bg`. Pass.

## 3. Primitives

`tone="warning"` added to Button and Badge. States checked in both themes: default, hover, focus, active, disabled,
error. `aria-*` unchanged (tone is visual only, and the Badge text says "Warning").

## 4. Specimen page

`specimens/button.html` and `specimens/badge.html` gained a warning row. Shots taken from them: 12 per theme.

## 5. Touch and overflow

Longest label "Review warnings before publishing" clipped at 390 px in the toolbar. Allowed wrapping in the toolbar
variant.

## 6. Guards

Style guards: 0 offenders before, 0 after. No guard changed.

## Hand-back

Files changed (6), contrast table above, guard counts, 24 shots. Review to Frontend Lead Agent.
