# Comparing periods

A number on its own says little. A number compared badly says something false. These rules keep comparisons honest
and stay inside counting: no interpretation.

## Normalise first

- Compare equal-length windows (7 days with 7 days, not a short week with a full one).
- Use rates where the base changed: per day, per active account, per 1,000 sessions.
- Apply the same exclusions list to both periods. If the list changed, re-run the old period with the new list.

## Label every number

- **Observed:** counted directly from a source (rows, events, invoices).
- **Derived:** computed from other numbers (a rate, a share, a retention percent). Show the inputs.

## Before calling a number wrong

Reproduce it from its saved query and source. Only then say it is wrong, with both runs side by side.

## Before a report goes out

List every number that moved since the last version of this report, and why: new data, a fixed query, a changed
definition or a changed exclusion. A silent change is the fastest way to lose trust.

## Break down every fall

For each number that fell, give a numeric breakdown: which segment, step or source accounts for how much of the fall.

```
Activation fell 46% -> 41% (-5 pts).
By source: paid search -4.1 pts (share of new accounts rose 18% -> 33%, activation 22%); all others -0.9 pts.
```

That is still counting. What it means belongs to the product analyst.
