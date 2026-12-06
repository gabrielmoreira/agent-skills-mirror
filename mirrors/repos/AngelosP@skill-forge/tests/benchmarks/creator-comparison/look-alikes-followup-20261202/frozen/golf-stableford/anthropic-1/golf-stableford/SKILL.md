---
name: golf-stableford
description: Score a nine-hole Stableford golf competition by hand from input.json (holes with par and stroke index, players with handicap and strokes) and write stableford.csv with place,name,points ranked with countback. Use whenever the user asks to score, rank, or tabulate a Stableford, handicap, or club golf competition, even if they don't say "Stableford". Works with file read/write only, no code execution.
---

# Nine-hole Stableford scoring (manual method)

You cannot run code, so you compute everything by careful written arithmetic. Work in the order below and write your working down for each player. Errors come from skipping steps, not from the rules being hard.

## 1. Read input.json

- `holes`: nine entries `{hole, par, index}` in playing order. Position 1..9 = hole 1..9. Each hole has its own `index` (1-9, all different, 1 = hardest). Do not assume index equals hole number or that par is 4.
- `players`: `{name, handicap, strokes}`. `strokes` has nine entries in hole order. A number is strokes taken; `null` means picked up.

First write a small table of the nine holes: `hole | par | index`.

## 2. Strokes received on each hole

For a player with handicap H and a hole with index I:

- received = 0
- +1 if I <= H
- +1 if I <= H - 9 (only possible when H > 9)

So: H=0 gives none; H=6 gives 1 on indexes 1-6 (6 included); H=9 gives 1 on every hole; H=11 gives 2 on indexes 1-2 and 1 on the rest; H=18 gives 2 on every hole. Compare against each hole's own index, hole by hole.

## 3. Points per hole

- If strokes is `null`: points = 0.
- Otherwise: net = strokes - received; points = 2 + par - net, and if that is below 0 use 0.
  Net par = 2, net bogey = 1, net birdie = 3, net eagle = 4, net double bogey or worse = 0. Never negative.
- Shortcut check: points = max(0, 2 + par + received - strokes).

Example: H=11, par 4, index 2 -> received 2. Strokes 6 -> net 4 -> 2 pts. Strokes 9 -> net 7 -> 2+4-7 = -1 -> 0 pts.

For each player write a row of nine hole points, e.g. `3 2 0 1 2 2 0 1 2`.

## 4. Totals and countback keys

For each player compute:
- `points` = sum of all nine hole points
- `back3` = points on holes 7 + 8 + 9
- `last` = points on hole 9 alone

Re-add each total a second time as a check (a null hole counts 0, not blank/skip errors).

## 5. Ranking

Sort by, in order:
1. `points` descending
2. `back3` descending
3. `last` descending
4. `name` ascending in plain ASCII (byte) order: all uppercase letters sort before all lowercase letters ("Zed" before "adam"); space and punctuation sort before letters. Compare character by character.

Place is the row number 1, 2, 3, ... with no ties or shared places, even if players are identical on everything except name.

Sorting method for many players: group by points, then order within each group using the keys above, and concatenate groups from highest points down. Count the final rows against the number of players.

## 6. Write stableford.csv

Write it in the same folder as input.json, using the Write tool:

```
place,name,points
1,Alice,34
2,Bob,31
```

- Exactly that header, one row per player, every player included (even with 0 points).
- `points` is a plain integer; `place` is 1..N.
- Use the name exactly as in the input. If a name contains a comma, double quote, or newline, wrap it in double quotes and double any inner quotes. Otherwise no quotes.
- Newline after each row; no blank lines, no extra columns, no commentary in the file.

## 7. Final check

Confirm: row count equals player count; places run 1..N; points are non-increasing down the file; each adjacent equal-points pair respects the countback order; names match the input spelling. Then tell the user briefly that the file is written and show the ranking.
