# Worked example (invented)

A small invoicing app is adding a dark theme.

## Contrast

```text
$ python3 scripts/contrast.py src/styles/tokens.css --only-fail
| Theme | Text token | Surface token | Ratio | Needs | Result |
|---|---|---|---|---|---|
| dark | --text-muted | --surface-raised | 3.86:1 | 4.5:1 | FAIL |

24 pairs, 1 below the threshold
```

`--text-muted` in dark moves from #808080 to #a0a0a0. A second run exits 0.

## Decision page

Two header options rendered at real size in `assets/decision-page.html`, desktop and phone, both themes. The owner
picks Take for desktop and Mix for phone ("proposed layout, current icon size"). The copied summary goes into the
brief.

## Review record (excerpt)

| # | Where | Finding | Rule broken | Severity | Owner |
|---|---|---|---|---|---|
| 1 | invoices list | row hover colour reused for "overdue" | one meaning per signal colour | high | UI engineer |
| 2 | settings | two button heights on one row | one control height per row | low | frontend |

Item 2 goes to `design-debt.md`. Item 1 blocks the release.

## Plan blocks

- Product Designer Agent: draw the overdue state in both themes with the new signal colour.
- UX Writer Agent: the overdue label and its help text.
- Frontend Lead Agent: tokens and the parity checklist for the dark theme.
