---
name: swim-heats
description: Seed swimmers for one event at a swimming gala into heats and lanes from input.json (lanes + swimmers with entry times, null = no time) and write heats.csv. Use whenever the user asks for heat sheets, lane assignments, seeding, or heats/lanes for a swim meet or gala, even if they don't say "seed".
---

# Swim heat seeding

Work by hand (no scripts available). Read `input.json` (`lanes`, `swimmers[{name, entry}]`), write `heats.csv` in the same folder. The rules below were derived from worked examples; follow them exactly.

## Steps

1. **Rank swimmers slowest → fastest.**
   - Swimmers with `entry: null` are slowest of all (shown as `NT`), ahead of any timed swimmer.
   - Then timed swimmers by entry time, larger number (slower) first.
   - Ties (including among all NT swimmers) are broken by full name, A→Z, as written (first name first, e.g. "Ben Carter" < "Rosa Hale"). Within the slow→fast list, the alphabetically earlier name is the *faster-ranked* one. See "Tie handling" below.

2. **Split into heats.** Let N = swimmers, L = lanes. Heats are filled from the fastest end: the fastest L swimmers form the last heat, the next-fastest L the one before, and so on. The leftover (slowest) swimmers form heat 1, which may be short. Heat 1 = slowest group, last heat = fastest group. E.g. 9 swimmers/6 lanes → heat 1 has 3, heat 2 has 6; 10/6 → 4 and 6; 8/5 → 3 and 5. If N is an exact multiple of L, all heats are full. If N = 0, write only the header.

3. **Assign lanes within each heat.** Rank that heat's swimmers fastest (rank 1) → slowest. Use this lane priority order (center out, alternating right then left):
   - c = ceil(L/2). Order: c, c+1, c−1, c+2, c−2, c+3, … (skip lanes outside 1..L).
   - 6 lanes: 3,4,2,5,1,6. 5 lanes: 3,4,2,5,1. 8 lanes: 4,5,3,6,2,7,1,8.
   - Rank 1 gets the first lane in the order, rank 2 the second, etc. A short heat with k swimmers uses only the first k lanes of the order (e.g. 3 swimmers on 6 lanes → lanes 3,4,2; 4 swimmers → 3,4,2,5).

4. **Write rows** ordered by heat ascending, then lane ascending (not by rank).

## Tie handling
Within a heat, equal times (or multiple NTs) are ranked fastest-first by name A→Z: the alphabetically first name gets the better lane. Example: Finn Avery, Ivan Petrov, Nora Eads all 37 → ranks by name Finn (lane 4), Ivan (lane 2), Nora (lane 5). Ties spanning a heat boundary use the same ordering (alphabetically earlier = faster-ranked = goes to the later heat).

## Output format
```
heat,lane,swimmer,entry
1,2,Theo Adams,44
```
- Header exactly `heat,lane,swimmer,entry`; one row per swimmer; no quoting needed unless a name contains a comma (then quote it).
- `entry` is the integer, or `NT` when null.
- Plain newlines, no blank lines, no extra columns.

## Check before finishing
Every swimmer appears exactly once; no lane repeated within a heat; all heats except heat 1 are full; heat 1 holds the slowest/NT swimmers; the center lane in each heat has that heat's fastest swimmer.

## Worked example (6 lanes, 10 swimmers: 3 NT, others 36,37,37,37,39,40,42)
Slow→fast: Ben Carter NT, Rosa Hale NT, Theo Adams NT (ranked fastest-first by name: Ben, Rosa, Theo), Abby 42 … Heat 1 (4 swimmers): Abby 42 → lane 3, Ben → 4, Rosa → 2, Theo → 5. Heat 2: Milo 36→3, Finn 37→4, Ivan 37→2, Nora 37→5, Ella 39→1, Quinn 40→6.
