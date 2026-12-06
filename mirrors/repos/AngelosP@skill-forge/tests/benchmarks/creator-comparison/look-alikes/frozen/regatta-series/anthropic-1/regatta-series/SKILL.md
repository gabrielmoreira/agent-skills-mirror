---
name: regatta-series
description: Score a one-design dinghy regatta series (low-point system with DNF/OCS/DNS/DSQ/SCP codes, one discard from 4+ races, tie-breaks) from an input.json of boats and races, writing series.csv and race-winners.json. Use whenever the user asks to score, tabulate, rank or produce results for a sailing/regatta/race series from race officer sheets, even if they do not name the codes. Works by hand-calculation instructions only; no code execution is needed.
---

# Regatta series scoring (by hand, no tools to run code)

You cannot run programs, so you compute everything yourself. Mistakes come from skipped steps, so work through the steps in order and write out intermediate tables in your reasoning before writing files.

## Step 1: Read input.json
- `boats`: list of {sail, name}. Let **N** = number of boats in `boats` (all are entered).
- `races`: list of {race, finishers, codes}. Keep the array order; that is the sailing order. Let **R** = number of races.
- Sail numbers are whole numbers; compare them numerically, not as text.

## Step 2: Score each race (repeat per race)
1. Build the code lookup from `codes` (sail -> code).
2. **S (starters)** = (number of sails in `finishers`, DSQ boats included) + (number of boats coded DNF or OCS). DNS boats and absent boats are not starters.
3. Make the **scoring order**: copy `finishers` in order, delete every boat coded DSQ. The remaining boats get places 1, 2, 3... in that order (everyone behind a DSQ boat moves up one).
4. Points for each boat in `boats`:
   - In scoring order, no code: its place.
   - SCP: min(place + 3, S + 1), where place is its place in the scoring order. The penalty does not change anyone else's place.
   - DNF or OCS: S + 1.
   - DNS: N + 1.
   - Not in finishers and not in codes (did not come): N + 1.
   - DSQ: N + 1.
5. Check: every boat has exactly one score for the race. Plain finishers should hold the places 1..k with gaps only where an SCP boat sits (SCP boats keep their place slot but score more).

Note N+1 and S+1 differ: only DNF/OCS use S+1; DNS, absent and DSQ use N+1.

## Step 3: Race winner
The winner of a race is the boat that scored exactly 1 point: the place-1 boat in the scoring order, provided it has no SCP code (an SCP boat scores at least 2). If the place-1 boat has SCP, nobody scored 1; write `"sail": null` for that race and tell the user in your final reply. Use the `race` value from the input for the `race` field (keep its type, e.g. number).

## Step 4: Discard (only if R >= 4)
If R < 4, no discards: no brackets, net = total.
If R >= 4, for each boat:
- Candidates are the boat's races where it is NOT coded DSQ (a DSQ can never be discarded).
- Discard the highest score among candidates. If the highest value occurs in several candidate races, discard the **latest** of those races.
- A DNS/absent score of N+1 is discardable like any other score.
- If a boat has no candidate (DSQ in every race), it has no discard.
- total = sum of all R scores (the discarded one included); net = total - discarded score.

## Step 5: Rank
Sort by these keys in order, lower is better, stopping at the first difference:
1. net.
2. Tie-break A: take each boat's scores with the discarded race removed (all scores if no discard), sort ascending (best to worst), compare element by element; the lower value at the first difference wins.
3. Tie-break B: compare full race scores (discard counted this time) from the final race backwards: race R, then R-1, ... down to race 1. Lower wins at the first difference.
4. Ascending sail number.
Ranks are 1, 2, 3... with no shared ranks. When sorting many boats, first group by net, then resolve each tied group on its own, and re-verify the final order by reading it top to bottom.

## Step 6: Write series.csv (beside input.json)
- Header: `rank,sail,boat,r1,r2,...,rR,total,net` (one r column per race, in array order).
- One row per boat, in rank order. Race cells are plain integers; the discarded cell is written in brackets, like `(8)`. No spaces after commas.
- If a boat name contains a comma, quote it with double quotes (double any inner quotes).
- Lines end with a newline; no extra blank lines.

Example row (6 races, discard in race 3): `3,214,Kestrel,4,2,(9),5,1,3,15,24`... then verify: total is the sum of all six including 9, net = total - 9. (Adjust numbers to your data; this only shows layout.)

## Step 7: Write race-winners.json (beside input.json)
A JSON array, one object per race in race order: `[{"race": 1, "sail": 123}, ...]`.

## Final checks before finishing
- Each row: total = sum of all cells (bracket included), net = total - bracketed value.
- Row count = N; rank column 1..N.
- Re-derive two or three of the trickiest scores (DSQ shifts, SCP caps, ties) from the rules above.
- Report in your reply any race with no 1-point boat, and any tie-break that decided a position.
