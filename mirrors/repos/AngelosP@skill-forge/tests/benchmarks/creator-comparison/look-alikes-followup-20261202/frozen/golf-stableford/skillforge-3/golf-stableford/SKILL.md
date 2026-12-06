---
name: golf-stableford
description: "Use this skill when the user wants to score a nine-hole Stableford golf competition, compute Stableford points with handicap strokes and a leaderboard ranked with countback on holes 7-9 and hole 9, e.g. from an input.json of holes (par, stroke index) and players (handicap, strokes) written to stableford.csv. Not for stroke play, match play, or 18-hole scoring."
---

# Nine-hole Stableford scoring

## When to use
Use for a nine-hole Stableford result from `input.json` (in the working folder). Output is `stableford.csv` beside it. No commands are needed; compute by hand carefully.

## Input
`input.json`:
- `holes`: nine `{hole, par, index}`; hole 1..9, index a distinct whole number 1..9 (1 = hardest).
- `players`: `{name, handicap, strokes}`; handicap integer 0..18; `strokes` has nine entries in hole order, each a number or `null` (picked up).

Read the file first. Match strokes to holes by position (entry i is hole i, in playing order; if `holes` is out of order, sort by `hole` ascending first).

## Rules (exact formulas)
For each player and hole with `par`, `index`, `taken`:
1. `received = (index <= handicap ? 1 : 0) + (index <= handicap - 9 ? 1 : 0)`.
   - Handicap 0: none. Handicap 9: one on every hole. Handicap 18: two on every hole. `handicap - 9` negative or 0 gives no second stroke.
2. If `taken` is `null`: `points = 0`.
3. Otherwise `net = taken - received`, `points = max(0, 2 + par - net)`.
   - Net par = 2, net bogey = 1, net double bogey or worse = 0 (never negative). Net better than par scores more (net birdie 3, eagle 4).
4. `total` = sum of the nine hole points.
5. `back3` = points on holes 7+8+9; `h9` = points on hole 9.

## Ranking
Sort players by:
1. `total` descending
2. `back3` descending
3. `h9` descending
4. `name` ascending in plain ASCII byte order (uppercase before lowercase, space before letters; compare character by character, a shorter prefix goes first).

`place` is the 1-based row number: 1, 2, 3, ... Never shared, even for identical results.

## Output
Write `stableford.csv` beside `input.json`:
```
place,name,points
1,Alice,30
```
- Header exactly `place,name,points`; one row per player; `points` is `total`; `back3`/`h9` are not output.
- Newline-separated lines. If a name contains a comma, double quote or newline, wrap it in double quotes and double any inner quotes; otherwise write it unquoted.

## Steps
1. Read `input.json`.
2. For each player, write out the nine hole lines (received, net, points) before summing; double-check sums.
3. Sort per the Ranking rules.
4. Write the CSV and re-read it to verify row count equals player count and places run 1..N.

## Edge cases
- `null` anywhere = 0 points on that hole only; other holes still count.
- A zero-player list: write the header only.
- Don't ask questions; if the data conflicts with the stated shape (e.g. wrong number of strokes), score what is present, treat missing entries as `null`, and tell the user.

## Worked example
Handicap 11: `received` is 2 on index 1-2 (11-9=2), 1 on index 3-9. Par 4, index 2: taken 6 -> net 4 -> 2+4-4 = 2 points. Taken 9 -> net 7 -> 2+4-7 = -1 -> 0 points. Handicap 6, index 6 hole, par 3, taken 4: received 1, net 3, points 2.
Tie: A and B both total 28; A has 5 on holes 7-9, B has 6 -> B above A. Equal there, higher hole-9 points wins; then name order.
