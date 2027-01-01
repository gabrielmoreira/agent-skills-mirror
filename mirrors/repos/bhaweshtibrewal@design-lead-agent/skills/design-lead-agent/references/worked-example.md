# Worked examples (invented)

## 1. One founder, first evening

Pebble is an invented app for piano teachers. One person builds it. Dark mode was added last week in five minutes.

```css
:root {
  --bg: #ffffff;
  --card: #ffffff;
  --text: #1c1c1e;
  --text-muted: #8e8e93;
}
.dark {
  --bg: #000000;
  --text: #f2f2f7;
}
```

```text
$ python3 scripts/contrast.py styles.css --only-fail --suggest
| Theme | Text token | Surface token | Ratio | Needs | Result |
|---|---|---|---|---|---|
| dark | --text | --card (not set in dark) | 1.12:1 | 4.5:1 | FAIL |
| dark | --text-muted (not set in dark) | --card (not set in dark) | 3.26:1 | 4.5:1 | FAIL |
| light | --text-muted | --bg | 3.26:1 | 4.5:1 | FAIL |
| light | --text-muted | --card | 3.26:1 | 4.5:1 | FAIL |

8 pairs, 4 below the threshold

What would pass on every surface of that theme (nearest colour of the same hue):
  dark: give --card its own value first, it still has #ffffff from the light theme
  light: --text-muted: #8e8e93 -> #76767b
```

What it means in plain words: in dark mode every card is still white, so the near-white text on it cannot be read. The grey
for hints is too light in the light theme as well.

Three changes, all in `styles.css`:

| Token | Theme | Was | Now | Why |
|---|---|---|---|---|
| `--card` | dark | not set (white) | `#1c1c1e` | the forgotten surface |
| `--text-muted` | light | `#8e8e93` | `#76767b` | the nearest grey that passes |
| `--text-muted` | dark | not set | `#98989f` | reads on black and on the new card |

Second run: 8 pairs, 0 below the threshold, exit 0. No screen was touched.

## 2. A bigger change, with other people

A small invoicing app is adding a dark theme.

### Contrast

```text
$ python3 scripts/contrast.py src/styles/tokens.css --only-fail
| Theme | Text token | Surface token | Ratio | Needs | Result |
|---|---|---|---|---|---|
| dark | --text-muted | --surface-raised | 3.86:1 | 4.5:1 | FAIL |

24 pairs, 1 below the threshold
```

`--text-muted` in dark moves from #808080 to #a0a0a0. A second run exits 0.

### Decision page

Two header options rendered at real size in `assets/decision-page.html`, desktop and phone, both themes. The owner
picks Take for desktop and Mix for phone ("proposed layout, current icon size"). The copied summary goes into the
brief.

### Review record (excerpt)

| # | Where | Finding | Rule broken | Severity | Owner |
|---|---|---|---|---|---|
| 1 | invoices list | row hover colour reused for "overdue" | one meaning per signal colour | high | UI engineer |
| 2 | settings | two button heights on one row | one control height per row | low | frontend |

Item 2 goes to `design-debt.md`. Item 1 blocks the release.

### Plan blocks

- Product Designer Agent: draw the overdue state in both themes with the new signal colour.
- UX Writer Agent: the overdue label and its help text.
- Frontend Lead Agent: tokens and the parity checklist for the dark theme.
