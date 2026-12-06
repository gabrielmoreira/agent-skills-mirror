---
name: golf-stableford
description: Score a nine-hole Stableford golf competition by hand from input.json (holes with par and stroke index; players with handicap and per-hole strokes, null = picked up) and write stableford.csv with place,name,points ranked with countback. Use whenever the user asks to score, rank, or tabulate a Stableford, golf club competition, handicap strokes, or leaderboard from input.json, even if they don't say "Stableford" explicitly.
---

# Golf Stableford scoring (by hand, no code)

You cannot run programs, so you compute everything yourself and write the file. Accuracy comes from working in small explicit tables and double-checking. Do not skip the written working; mental arithmetic across many players is where errors creep in.

## 1. Read input.json

- `holes`: nine `{hole, par, index}` in playing order. Position 1..9 = hole 1..9. Index is a unique 1-9 (1 hardest).
- `players`: `{name, handicap, strokes}`; `strokes` has nine entries in hole order, a number or `null` (picked up).

Write down a hole table first: hole, par, index.

## 2. Strokes received on a hole

For handicap H (0-18) and hole index I:

- received = 1 if I <= H, else 0
- plus 1 more if H > 9 and I <= H - 9

So H=6: strokes on index 1-6 only (6 included). H=11: two on index 1-2, one on every other hole. H=18: two on every hole. H=9: one on every hole. H=0: none.

Use the hole's **index**, not its hole number — they differ.

## 3. Points per hole

- If strokes is `null`: 0 points.
- Otherwise net = strokes − received; points = max(0, 2 + par − net).
  - net = par-2 → 4, par-1 → 3, par → 2, par+1 → 1, par+2 or worse → 0. Never negative.
  - Check: H=11, par 4, index 2: a 6 gives net 4 → 2 points; a 9 gives net 7 → 2+4−7=−1 → 0.

## 4. Work each player in a table

For every player write a line of nine per-hole points, e.g. `name (H=11): 2,1,0,3,2,2,1,0,2`. For each hole, show received strokes and net briefly while computing (e.g. `h2 par4 idx2 s6 rec2 net4 =2`). Then:

- total = sum of the nine points
- back3 = points on holes 7+8+9
- h9 = points on hole 9

Re-add each total a second time in a different order (e.g. holes 9→1) and confirm it matches. Recheck any hole where the player received strokes and the score is near par, and every `null`.

## 5. Rank

Sort by, in order:
1. total points, higher first
2. back3, higher first
3. h9, higher first
4. name ascending in ASCII order (byte order: uppercase letters before lowercase, space before letters, so "Zed" < "adam"; compare character by character)

Places are 1, 2, 3, … down the rows, never shared, even for identical rows (names are unique so the final tiebreak always separates).

Do the sort carefully: first group by total, then break ties within each group. Confirm the final list has every player exactly once.

## 6. Write stableford.csv

Write beside input.json (same folder). Content:

```
place,name,points
1,Alice,30
2,Bob,28
```

- Header exactly `place,name,points`; one row per player; no extra columns or blank lines.
- `points` is the total only (not countback figures).
- If a name contains a comma, double quote, or newline, wrap it in double quotes and double any inner quotes. Otherwise write names verbatim, preserving case and spaces.
- Zero players: write just the header.

## 7. Final check

Row count equals player count, places run 1..N, points are non-increasing down the file, and each tied pair respects the countback rules. Then reply briefly with the ranking and mention nothing was run programmatically.
