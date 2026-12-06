---
name: swim-heats
description: "Use this skill when the user wants to seed swimmers for one event at a club swimming gala into heats and lanes from entry times, e.g. 'seed the heats', 'assign lanes', 'make a heat sheet', reading input.json (lanes, swimmers with entry or null) and writing heats.csv. Not for scoring results, relays, or multi-event programmes."
---

# Swim heat seeding

Turn `input.json` into `heats.csv` (same folder) by following the rules below exactly. No scripts are needed; work it out by hand.

## Input
`input.json`: `{"lanes": L, "swimmers": [{"name": "...", "entry": 38 | null}, ...]}`.
`entry` is whole seconds; `null` means no time ("NT"). Names are unique. If the file is missing or `lanes` is not a positive integer, stop and tell the user; do not guess.

## Steps
1. **Seed order (fastest first).** Timed swimmers first, sorted by `entry` ascending, ties by `name` ascending (plain character comparison, case-sensitive). Then all NT swimmers, sorted by `name` ascending. Number them seed 1..N. (Input order is never used.)
2. **Heat sizes.** N = swimmer count, L = lanes, H = ceil(N / L). The fastest heat (heat H) and every heat above heat 1 are full (L swimmers); heat 1 takes the remainder: size1 = N - L*(H-1). Slowest swimmers go in heat 1, fastest in the last heat.
   - Heat h (2..H) holds seeds from `(H-h)*L + 1` to `(H-h+1)*L`.
   - Heat 1 holds seeds `(H-1)*L + 1` to N.
   - N = 0: write only the header row.
3. **Lane order.** Let c = ceil(L / 2). Build the lane sequence c, c+1, c-1, c+2, c-2, c+3, ... and drop any value below 1 or above L. This gives L lanes, each once. Examples: L=6 → 3,4,2,5,1,6; L=5 → 3,4,2,5,1; L=1 → 1.
4. **Assign lanes.** Within each heat, the swimmer with the best (lowest) seed gets sequence item 1, the next gets item 2, and so on. A partial heat uses just the first k items (e.g. 3 swimmers with L=6 use lanes 3,4,2). Lane order does not depend on heat size.
5. **Write `heats.csv`.** Header `heat,lane,swimmer,entry`. Rows sorted by heat ascending, then lane ascending. `entry` is the integer, or `NT` when null. Heats numbered from 1. Plain comma separators, `\n` line endings, trailing newline. If a name contains a comma or quote, wrap it in double quotes (double any inner quotes).
6. **Check.** Row count = N; every name appears once; no lane repeats within a heat; every lane is within 1..L.

## Worked example
L=5, swimmers: Owen 29, Lara null, Hana 32, Zoe 30, Dev 32, Pia 34, Gina null, Cara 31.
Seeds: Owen1, Zoe2, Cara3, Dev4 (tie with Hana, Dev < Hana), Hana5, Pia6, Gina7, Lara8.
H=2, heat 1 size = 8-5 = 3 → seeds 6-8; heat 2 → seeds 1-5. Lane order 3,4,2,5,1.
```csv
heat,lane,swimmer,entry
1,2,Lara Diaz,NT
1,3,Pia Clark,34
1,4,Gina Moss,NT
2,1,Hana Ito,32
2,2,Cara Doyle,31
2,3,Owen Fisher,29
2,4,Zoe Banks,30
2,5,Dev Anand,32
```

## Notes
- Only one event per run; no relays or age groups.
- A heat 1 with a single swimmer is allowed when the remainder is 1; do not rebalance.
