---
name: golf-stableford
description: Score a nine-hole Stableford golf competition from input.json (holes with par and stroke index, players with handicap and per-hole strokes, null = picked up) and write stableford.csv with place,name,points ranked with countback. Use whenever the user asks to score, rank, or tabulate a Stableford, golf club competition, handicap points, or leaderboard from such a file, even if they do not say "Stableford".
---

# Nine-hole Stableford scoring (by hand, no code execution)

You cannot run programs, so you compute everything by careful reasoning and write the CSV file yourself. Accuracy comes from working in a fixed, written-out order and double-checking arithmetic. Do not skip the written working: mistakes happen when totals are done "in your head".

## 1. Read the input
Read `input.json` from the working folder. Note:
- `holes`: nine entries `{hole, par, index}`, hole 1..9. Index is unique per hole (1 = hardest).
- `players`: `{name, handicap, strokes}`; `strokes` has nine entries in hole order, each a number or `null` (picked up).

Match strokes to holes by position (entry 1 = hole 1, etc.). If `holes` were not listed in order, sort by `hole` first.

## 2. Strokes received on each hole
For a player with handicap H and a hole with index I:

received = (1 if I <= H else 0) + (1 if I <= H - 9 else 0)

So H=0 gets none; H=6 gets one on indexes 1-6; H=9 gets one on every hole; H=11 gets two on indexes 1-2 and one on the rest; H=18 gets two on every hole. The second term only applies when H > 9 (when H <= 9, H-9 <= 0 and no index qualifies).

## 3. Points on each hole
- If strokes is `null`: points = 0.
- Otherwise net = strokes - received, and points = max(0, 2 + par - net).

Check: net par = 2, net bogey = 1, net double bogey or worse = 0 (never negative), net birdie = 3, net eagle = 4. A hole-in-one or low net can give more than 3; just apply the formula.

Example: H=11, par 4, index 2 (receives 2). Strokes 6 → net 4 → 2+4-4 = 2. Strokes 9 → net 7 → 2+4-7 = -1 → 0.

## 4. Work table
For each player write one line of working, e.g.:

`Ann (H11): h1 3→2 ... | pts per hole: [2,1,0,3,2,2,1,0,2] total 13, back3 (h7-9) = 3, h9 = 2`

For each player record: nine hole points (list), total, back3 = points on holes 7+8+9, and h9 = points on hole 9. Re-add each total a second time by a different route (e.g. sum the first five, then the last four) and confirm they match.

## 5. Rank
Sort by, in order:
1. total points, higher first
2. back3 (holes 7, 8, 9 combined), higher first
3. h9 points, higher first
4. name in ascending ASCII order (byte order: all uppercase letters before all lowercase letters, space before letters, so "Zed" comes before "adam"; compare character by character, a shorter prefix comes first)

Ties never share a place. To sort reliably with many players: group by total, then within each group apply the tiebreaks. Write out the final ordered list before writing the file, and verify that each adjacent pair is correctly ordered.

## 6. Write stableford.csv
Write it in the same folder as `input.json`:

```
place,name,points
1,Name,31
2,Name,30
```

- Header exactly `place,name,points`.
- One row per player (every player, including those with 0 points), place = 1, 2, 3, ... in row order.
- `points` is the total (plain integer). Use the name exactly as in the input. If a name contains a comma, double quote, or newline, wrap it in double quotes and double any inner quotes; otherwise no quoting.
- End each row with a newline, no blank lines, no extra columns.

## 7. Final check
Confirm: row count equals number of players, no name missing or duplicated, places run 1..N, points are non-increasing down the file, and a few players' totals re-verified from raw strokes. Then tell the user briefly the file was written and who won.

## Edge cases
- No players: write only the header line.
- All strokes null: 0 points; that player ranks by the tiebreaks as usual.
- Handicap 0 and handicap 18 are valid; apply the formula as written.
