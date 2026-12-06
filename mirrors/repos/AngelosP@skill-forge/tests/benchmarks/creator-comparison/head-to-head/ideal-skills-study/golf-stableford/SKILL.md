---
name: golf-stableford
description: Scores a nine-hole golf Stableford competition (input.json with holes of par and stroke index, and players with handicap and strokes) into stableford.csv with place, name and points. Use when asked to work out Stableford points, handicap strokes received or a golf club competition result.
---

# Golf Stableford

Score every player in `input.json`. Write exactly one file beside it: `stableford.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Strokes received on a hole:** 1 when the hole's `index` is **less than or equal to** the handicap (handicap 6 gets a stroke on index 1 to 6, index 6 included). A handicap above 9 gets **one more** stroke on every hole whose index is less than or equal to handicap - 9. So handicap 11 gets 2 strokes on index 1 and 2, and 1 stroke on the rest.
2. **Net score** on a hole = strokes taken - strokes received.
3. **Points on a hole** = 2 + par - net, but **never below 0**. Net par is 2, net bogey is 1, anything worse is 0 (never negative). A `null` hole (picked up) is 0.
4. **Total** = points over all nine holes.
5. **Order:** most points first. Equal points: more points on holes 7, 8 and 9 together goes higher; then more points on hole 9 alone; then ascending ASCII order of name. Not holes 1-3, and not straight to name.
6. **place** is 1, 2, 3 ... down the rows, never shared.

## Output

`stableford.csv` with header `place,name,points` and one row per player.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each player, write the strokes received on each hole from the index (watch for the second stroke when the handicap is 10 or more).
2. For each hole, compute net and points, clamping at 0. Keep the per-hole points: you need holes 7-9 and hole 9 for ties.
3. Add the totals, order the players, and number the places.
