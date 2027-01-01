# Worked examples (invented products, files and numbers)

## A. One evening, two screens

A booking app for piano teachers, built by one person with a coding agent. The files are in `scripts/sample-app/`.

```text
$ python3 scripts/literal_colours.py scripts/sample-app --tokens scripts/sample-app/tokens.css
| Colour | Times | Use instead | Where |
|---|---|---|---|
| #18181b (as text) | 1 | --text (same) | scripts/sample-app/Bookings.tsx:5 |
| #1e4fd8 (as background) | 1 | --accent (same) | scripts/sample-app/Bookings.tsx:8 |
| #737373 (as text) | 1 | --text-muted (near, distance 1.4) | scripts/sample-app/Bookings.tsx:6 |
| #f4f4f5 (as background) | 1 | --surface-raised (same) | scripts/sample-app/bookings.css:2 |
| #fff (as text) | 1 | no text token. --bg has this colour but is for something else | scripts/sample-app/Bookings.tsx:8 |
| bg-white | 1 | a palette class, use the class of a token | scripts/sample-app/Bookings.tsx:4 |
| red (as text) | 1 | no token near it | scripts/sample-app/bookings.css:2 |
| rgba(0, 0, 0, 0.12) | 1 | see-through, needs a token of its own | scripts/sample-app/bookings.css:1 |
| text-gray-500 | 1 | a palette class, use the class of a token | scripts/sample-app/Bookings.tsx:7 |

9 colours outside the tokens in 2 of 2 files read, 1 allowed by a note
```

What was done with the nine:

| Colour | Decision |
|---|---|
| `#18181b`, `#f4f4f5` | same as a token, swapped |
| `#1e4fd8` | a typo of the accent, swapped. Nobody had seen it |
| `#737373`, `text-gray-500` | two more greys for one job, both become `--text-muted` |
| `#fff` on the button | the script is right: white text has no token. New: `--on-accent` |
| `red` | a job without a token. New: `--text-danger`, with a word beside it |
| `bg-white` | stays white in dark mode, so it was a bug. Becomes `--bg` |
| `rgba(0, 0, 0, 0.12)` | invisible on black. New: `--hairline` with a value per theme |

Nine places, three new tokens. Then the tokens themselves:

```text
$ python3 scripts/contrast.py scripts/sample-app/tokens.css --only-fail --suggest
| Theme | Text token | Surface token | Ratio | Needs | Result |
|---|---|---|---|---|---|
| dark | --text-muted (not set in dark) | --bg | 4.35:1 | 4.5:1 | FAIL |
| dark | --text-muted (not set in dark) | --surface-raised | 3.52:1 | 4.5:1 | FAIL |
| light | --text-muted | --surface-raised | 4.40:1 | 4.5:1 | FAIL |

8 pairs, 3 below the threshold

What would pass on every surface of that theme (nearest colour of the same hue):
  dark: --text-muted: #71717a -> #83838c
  light: --text-muted: #71717a -> #6f6f78
```

The muted grey was never given a dark value. Both values from the last two lines went in, and the next run ended with
8 pairs, 0 below the threshold. The check now stands beside the tests with no `--max`, so the count stays at zero.

## B. A new "warning" tone for Button and Badge

### Card

"Add a warning tone to Button and Badge. Both themes." Write list: `tokens/`, `primitives/Button.tsx`,
`primitives/Badge.tsx`, `specimens/`, `docs/design.md`.

### 1. Tokens

| Token | Light | Dark |
|---|---|---|
| `--warning-bg` | `#FFF4D6` | `#3A2E0A` |
| `--warning-fg` | `#6B4A00` | `#FFD873` (then `#FFE9B0`) |

### 2. Contrast table (computed)

Surfaces: `--surface` is `#FFFFFF` light and `#1A1A1A` dark. `--surface-raised` is `#F2F2F2` light and `#6A6A6A` dark.

| Text token | On surface | Light | Dark | Pass (4.5:1) |
|---|---|---|---|---|
| `--warning-fg` | `--warning-bg` | 7.3 | 9.7 | yes |
| `--warning-fg` | `--surface` | 8.0 | 12.6 | yes |
| `--warning-fg` | `--surface-raised` | 7.2 | 3.9 | **no** |

Dark `--surface-raised` failed. Raised dark `--warning-fg` to `#FFE9B0`: 4.5 on `--surface-raised` and
11.1 on `--warning-bg`. Pass.

### 3. Primitives

`tone="warning"` added to Button and Badge. States checked in both themes: default, hover, focus, active, disabled,
error. `aria-*` unchanged (tone is visual only, and the Badge text says "Warning").

### 4. Specimen page

`specimens/button.html` and `specimens/badge.html` gained a warning row. Shots taken from them: 12 per theme.

### 5. Touch and overflow

Longest label "Review warnings before publishing" clipped at 390 px in the toolbar. Allowed wrapping in the toolbar
variant.

### 6. Guards

Style guards: 0 offenders before, 0 after. No guard changed.

### Hand-back

Files changed (6), contrast table above, guard counts, 24 shots. Review to Frontend Lead Agent.
