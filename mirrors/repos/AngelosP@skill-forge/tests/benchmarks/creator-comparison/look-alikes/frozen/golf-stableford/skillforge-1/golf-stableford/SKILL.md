---
name: golf-stableford
description: "Use this skill when the user wants to score a nine-hole Stableford golf competition: compute Stableford points from handicaps, stroke index and per-hole strokes (with picked-up holes), rank players with countback, and produce a leaderboard such as stableford.csv from input.json. Not for stroke play, match play, 18-hole or other scoring systems."
---

# Nine-hole Stableford scoring

Work by hand (no commands needed). Read `input.json` in the working folder and write `stableford.csv` beside it.

## Input
`input.json`: `holes` = nine `{hole, par, index}` (hole 1..9, index a distinct whole number 1..9, 1 hardest); `players` = list of `{name, handicap, strokes}`; handicap is an integer 0..18; `strokes` has nine entries in hole order, each a number or `null` (picked up).

If the file is missing or malformed, stop and tell the user. Otherwise do not ask questions; follow the rules as written. Match holes by position in hole order (hole 1 first). If `holes` is not listed in order, sort by `hole`.

## Per player, per hole
Let `h` = handicap, `i` = hole index.
1. Strokes received: `received = (1 if i <= h else 0) + (1 if i <= h - 9 else 0)`.
   - Handicap 0: none. Handicap 9: one on every hole. Handicap 18: two on every hole. When `h - 9` is zero or negative the second term is 0.
2. If strokes is `null`: points = 0.
3. Otherwise `net = strokes - received`, `points = max(0, 2 + par - net)`.
   - Never negative. Net par = 2, net bogey = 1, net birdie = 3, net eagle = 4, worse than a net bogey = 0.

Record the nine hole points for each player, then:
- `total` = sum of all nine.
- `back3` = points on holes 7 + 8 + 9.
- `last` = points on hole 9.

## Ranking
Sort by: `total` descending, then `back3` descending, then `last` descending, then `name` ascending in ASCII order (byte order: uppercase before lowercase, space before letters; compare character by character, a shorter prefix comes first).
`place` is the 1-based row position (1, 2, 3, ...). Places are never shared, even for identical results.

## Output
Write `stableford.csv` with the first line exactly `place,name,points` and one row per player, `points` being the total:
```
place,name,points
1,Ann,30
```
Use newline line endings, no spaces around commas, no extra columns. If a name contains a comma, quote, or newline, wrap it in double quotes and double any inner quotes. Include every player, including those with 0 points. If `players` is empty, write only the header.

## Worked example
Handicap 11: `h-9 = 2`, so index 1 and 2 get two strokes, indexes 3..9 get one. Par 4, index 2: a 6 gives net 4, points `max(0, 2+4-4) = 2`. A 9 gives net 7, `max(0, 2+4-7) = 0` (not -1). Par 3, index 9, strokes 4: received 1, net 3, points 2.
Handicap 6 on index 6: `6 <= 6` so a stroke is received; index 7 gets none.

## Check before finishing
- Each player has nine hole scores; picked-up holes are 0.
- Row count equals player count; places run 1..N in order.
- Ties were broken in the order total, holes 7-9, hole 9, name.
