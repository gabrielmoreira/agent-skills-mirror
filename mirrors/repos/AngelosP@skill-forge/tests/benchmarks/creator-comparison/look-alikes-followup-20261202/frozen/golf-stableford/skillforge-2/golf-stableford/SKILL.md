---
name: golf-stableford
description: "Use this skill when the user wants to score a nine-hole Stableford golf competition, work out Stableford points with handicap strokes, rank players with countback, or produce a leaderboard/results table from hole pars, stroke indexes and each player's strokes (including picked-up holes). Not for stroke play, match play, or 18-hole scoring."
---

# Nine-hole Stableford scoring

Work by hand from the files; no commands are needed.

## Input
Read `input.json` in the working folder:
- `holes`: nine `{hole, par, index}` (hole 1..9; index is a distinct whole number 1..9, 1 = hardest).
- `players`: `{name, handicap, strokes}`; handicap is an integer 0..18; `strokes` has nine entries in hole order, each a number or `null` (picked up).

If the file is missing or malformed, say so; do not invent data. Match `strokes[i]` to the hole in position i (sort holes by `hole` if they are out of order).

## Per player, per hole
1. Strokes received:
   `received = (index <= handicap ? 1 : 0) + (index <= handicap - 9 ? 1 : 0)`
   The second term is 0 whenever handicap <= 9 (index >= 1 never satisfies a value <= 0). Index equal to handicap counts.
2. If `strokes` is `null`: points = 0.
3. Otherwise `net = strokes - received` and
   `points = max(0, 2 + par - net)`.
   Never negative: net par = 2, net bogey = 1, worse = 0, net birdie = 3, etc.
4. Keep the nine hole points in a list.

## Per player totals
- `points` = sum of all nine hole points.
- `back3` = points on holes 7 + 8 + 9.
- `h9` = points on hole 9.

## Ranking
Sort by: `points` descending, then `back3` descending, then `h9` descending, then `name` ascending in plain ASCII order (byte order: uppercase before lowercase, space before letters; not case-insensitive). Place = row number 1, 2, 3, ...; places are never shared, even for complete ties.

## Output
Write `stableford.csv` beside `input.json`:
- Header line exactly `place,name,points`
- One row per player, e.g. `1,Alice,30`
- Only these three columns; countback values are not output. Use `\n` line endings with a final newline. If a name contains a comma, quote it per CSV rules (double any inner quotes).
- Zero players: write just the header.

## Worked example
Handicap 11: strokes received are 2 on index 1-2 (11-9=2), 1 on index 3-9 (all <= 11). Par 4, index 2, strokes 6: net 4, points 2+4-4 = 2. Strokes 9: net 7, points max(0, -1) = 0. Handicap 6, par 3, index 6, strokes 4: received 1, net 3, points 2. Handicap 0 with strokes 5 on a par 4: net 5, points 1. A `null`: 0.

Tie: A and B both 28 points; A has 7 on holes 7-9, B has 6, so A is placed higher. If equal, compare hole 9; then name.

## Check before finishing
- Every player has nine hole scores and the row count equals the player count.
- Rows are in descending points order, places run 1..N.
- Re-add each player's total once more.
