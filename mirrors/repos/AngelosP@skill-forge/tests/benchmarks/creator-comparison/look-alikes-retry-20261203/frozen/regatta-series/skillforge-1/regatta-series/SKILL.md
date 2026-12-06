---
name: regatta-series
description: "Use this skill when the user wants a dinghy or sailing regatta series scored from race officer sheets: low-point race scores, finishing places, DNF/OCS/DNS/DSQ/SCP codes, a discard, tie-breaks, a final series ranking, and race winners. Not for handicap/rating-corrected racing or non-sailing league tables."
---

# Regatta series scoring (low point, one design)

Work by reading `input.json` and writing files by hand; do not rely on running code. Do the arithmetic carefully and re-check it.

## Inputs
`input.json` in the working folder:
- `boats`: `[{sail, name}]`, all boats entered. `N` = number of boats.
- `races`: `[{race, finishers, codes}]` in sailing order. `finishers` = sail numbers in crossing order. `codes` = `[{sail, code}]`, code in DNF, OCS, DNS, DSQ, SCP.
- `R` = number of races. Race columns are `r1..rR` by position in the array (not by the `race` value).

Ignore handicaps, wind, course and times. All boats in `boats` count. If a sail in a race is not in `boats`, ignore it for ranking but mention it in the reply.

## Step 1: per-race scores
For each race, for each boat in `boats`:
1. `S` (starters) = count(finishers) + count(codes DNF or OCS). DSQ boats are in finishers so they count; DNS and absent boats do not.
2. `place` for each non-DSQ finisher = its 1-based position in finishers after deleting DSQ boats from the list.
3. Score:
   - normal finisher: `place`
   - SCP: `min(place + 3, S + 1)` (other boats do not move)
   - DNF or OCS: `S + 1`
   - DNS, absent (not in finishers and not in codes), or DSQ: `N + 1`
   
   Scores are whole numbers. Mark DSQ scores as non-discardable.
4. Winner of the race = the boat whose score is 1 (the first non-DSQ finisher, unless that boat is SCP, since SCP scores at least 4 or S+1). If no boat scored 1, use `null` as the sail.

## Step 2: discard
- If `R >= 4`: for each boat, consider only races where it was not DSQ. Discard the highest score among them; if the highest value occurs in several races, discard the latest of those races. Only one discard, even at R = 5.
- If `R < 4`, or every race of a boat is DSQ, the boat has no discard.
- `total` = sum of all R scores (including the DSQ and discarded ones). `net` = total - discarded score (or total if no discard).

## Step 3: ranking
Sort boats by these keys in order (all ascending, lower is better):
1. `net`.
2. The boat's scores with the discard removed (only if a discard exists), sorted best to worst, compared element by element; the lower value at the first difference wins.
3. Scores in race order from the final race back to race 1, all scores including the discarded one: compare r_R, then r_(R-1), ... and the lower wins at the first difference.
4. Sail number ascending.

Ranks are 1..N with no shared ranks.

## Step 4: write outputs (beside input.json)
**series.csv**: header `rank,sail,boat,r1,...,rR,total,net`; one row per boat in rank order. Race cells are plain integers; the discarded cell is wrapped in brackets, e.g. `(8)`. Boat names containing a comma or double quote must be CSV-quoted (wrap in double quotes, double any inner quote). Use `\n` line endings; no blank trailing row.

**race-winners.json**: JSON array, one object per race in race order: `[{"race": <race value from input>, "sail": <sail number>}]`.

## Worked example
N = 8 entered. Race with finishers `[A, B, C, D, E]`, codes: B DSQ, E SCP, F DNF. S = 5 + 1 = 6.
- A: place 1 → 1. B: DSQ → 9. C: place 2 → 2. D: place 3 → 3.
- E: place 4, +3 = 7, cap S+1 = 7 → 7. F: DNF → 7. Absent boats and DNS → 9.
- Winner: A.

## Checks before finishing
- Every boat has R scores; each row has total = sum of all cells (bracketed included).
- At most one bracket per row; none when R < 4; never on a DSQ score.
- Ranks 1..N; files named exactly `series.csv` and `race-winners.json`.
