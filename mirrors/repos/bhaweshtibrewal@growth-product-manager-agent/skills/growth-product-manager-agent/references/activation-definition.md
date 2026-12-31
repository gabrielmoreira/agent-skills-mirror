# Activation definition worksheet

Pick the activation event and its window from data, not from a slide. Redo it when the product's core changes.

## 1. List candidate events

Five to eight events a new account can do in its first two weeks. Read the names from the code.

| Candidate event | Accounts that did it in the window | Share of new accounts |
|---|---|---|
| `<event>` | `<count>` | `<share>` |

## 2. Compare retention of doers and non-doers

For each candidate, compare week-4 retention of accounts that did it within the window against accounts that did not.

| Candidate | Did it: retained week 4 | Did not: retained week 4 | Gap | Doers (count) |
|---|---|---|---|---|
| `<event>` | `<x of n>` | `<y of m>` | `<points>` | `<n>` |

Rules:
- Show counts beside every share. Below about 30 accounts in a cell, say "too few to call".
- A big gap with very few doers is a lead, not a pick.
- This is correlation. Users who were going to stay anyway may also do the event. Say so.

## 3. Pick the window

Try 1, 3, 7 and 14 days. Pick the shortest window where most eventual doers have already done it (for example 80
percent). A shorter window gives a faster read.

## 4. Write the pick

```
Activation = <event> within <N> days of account creation.
Why: <gap and counts>. Doers retained <x> vs <y> at week 4 (n = <n> and <m>, <dates>).
Excluded: test and internal accounts.
Known weakness: <correlation, small cells, event gaps>.
Revisit on: <date or after N new accounts>.
```

Hand the written definition to `product-analyst-agent` so the metric is built the same way everywhere.
