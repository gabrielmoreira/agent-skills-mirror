# Worked example (invented)

Company A sells bicycle bags. One founder, no editor. The question: "How do I get fewer returns?" All files are in
`examples/shop/` of the repo.

## 1. Three things only the founder knows

| Asked | First answer | After one more question |
|---|---|---|
| A number of your own | "Returns went down a lot" | 66 return parcels in October, 38 in November, counted in the order list |
| Something that failed | "The size chart did nothing" | 90 euros for a picture, returns stayed at 65 |
| One real case | "People buy the wrong strap" | One rider sent the same bag back twice because of a wide frame |

Saved as `sources/from-you.md` with the date. The carrier's price list is saved next to it.

## 2. The first draft, checked

```text
$ python3 ../../skills/content-writer-agent/scripts/number_check.py draft.md --sources sources/
NOT FOUND   58%  (line 4)  change from 66 to 38 = -42.4%; 38 of 66 = 57.6%
            you wrote: Returns fell from 66 parcels in October to 38 in November, a drop of 58%
NOT FOUND   140  (line 8)
            you wrote: A return parcel costs us 4.90 euros, so the change saves about 140 euros a month
NOT FOUND   72%  (line 9)
            you wrote: In a survey 72% of riders said that they measure their frame
WORKED OUT  15%  (line 6)  change from 412 to 474 (and 412 of 474 = 86.9%)
            you wrote: They grew from 412 to 474, up 15%
OK          66  (line 3)  from-you.md:6
OK          38  (line 3)  from-you.md:6
OK          412  (line 6)  from-you.md:5
OK          474  (line 6)  from-you.md:5
OK          4.90  (line 8)  carrier-prices.txt:2
OK          90  (line 8)  from-you.md:7
10 figure(s) in draft.md: 3 not found, 1 worked out, 6 ok
```

What each line led to:

- **58%** is what is left, not the drop. The sum gives 42%.
- **140 euros a month** was worked out in the head: 28 parcels at 4.90 euros are 137.20. The sentence was cut to what the price
  list says, because one month proves no monthly saving.
- **72% of riders** came from nowhere. Cut.

## 3. After the fix

```text
WORKED OUT  28  (line 4)  66 - 38
            you wrote: Returns fell from 66 parcels in October to 38 in November: 28 fewer, a drop of 42%
WORKED OUT  42%  (line 4)  change from 66 to 38
            you wrote: Returns fell from 66 parcels in October to 38 in November: 28 fewer, a drop of 42%
WORKED OUT  15%  (line 6)  change from 412 to 474 (and 412 of 474 = 86.9%)
            you wrote: They grew from 412 to 474, up 15%
OK          66  (line 3)  from-you.md:6
OK          38  (line 3)  from-you.md:6
OK          412  (line 6)  from-you.md:5
OK          474  (line 6)  from-you.md:5
OK          4.90  (line 8)  carrier-prices.txt:2
OK          90  (line 8)  from-you.md:7
9 figure(s) in fixed.md: 3 worked out, 6 ok
```

The run exits 0. Three figures are sums, so the founder reads those lines once more.

## 4. Hand-back note

```text
Draft: examples/shop/fixed.md
Sources: 2, saved 2026-12-28
Figures: 9 traced (6 in a source, 3 worked out). Quotations: none in this piece
Hook line: We paid 90 euros for a size chart. One question worked better.
Open questions: two months are a short time. Count December before you call it a trend.
```
