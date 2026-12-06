---
name: regatta-series
description: Score a one-design dinghy regatta series (low-point system with DNF/OCS/DNS/DSQ/SCP codes, one discard, tie-breaks) from input.json, writing series.csv and race-winners.json. Use whenever the user asks to score, rank or tabulate a sailing/regatta/race series from race officer sheets, finishers lists and penalty codes, even if they don't name the format.
---

# Regatta series scoring (by hand, no code execution)

You cannot run programs, so work carefully on paper: build a score table in your reasoning, check it, then write the two files. Mistakes come from skipping steps, so do every step.

## 1. Read input.json
- `boats`: [{sail, name}]. Let **N = number of boats in `boats`** (all are entered).
- `races`: [{race, finishers, codes}] in sailing order. Let **R = number of races**. Column r1..rR follows the order of the array.
- Sail numbers are the identifiers. Compare them as whole numbers.

## 2. Score each race
For each race, work out:
1. **Valid order**: take `finishers` in order and remove boats coded DSQ. A boat's **place** is its position in this reduced list (1, 2, 3...). Boats behind a DSQ boat automatically move up.
2. **Starters S** = (count of ALL boats in `finishers`, DSQ and SCP boats included) + (count of boats coded DNF or OCS). DNS boats and absent boats are not starters.
3. Score every boat in `boats`:
   - Finisher with no code: its place.
   - SCP: min(place + 3, S + 1). The penalty moves nobody else.
   - DNF or OCS: S + 1.
   - DNS: N + 1.
   - Not in finishers and not in codes (absent): N + 1.
   - DSQ: N + 1.

Check each race: the places 1..k for the k valid finishers are all used (except where an SCP boat took its place's slot, which then scores differently). Re-verify the S count, since it uses the *unreduced* finisher list.

Worked example (N=8; 5 finishers, 1 DNF, S=6; second finisher DSQ; fifth finisher SCP): DSQ boat 9; third finisher now place 2 scores 2; fifth finisher is place 4, 4+3=7, cap S+1=7, scores 7; DNF scores 7.

## 3. Race winners
For each race, the winner is the boat scoring 1 point: the first boat in the reduced (non-DSQ) order, provided it has no SCP code. If the first valid boat has SCP, nobody scores 1; in that edge case name that first valid boat anyway (the race winner on the water) and mention it in your final reply. Write `race-winners.json` beside input.json:
```json
[{"race": 1, "sail": 12}, {"race": 2, "sail": 7}]
```
Use the `race` value from the input and `sail` as a number, one object per race in race order.

## 4. Discard
- If R < 4: no discard. Net = total.
- If R >= 4: each boat discards exactly one score (never two; R <= 5).
  - Candidates are the races where the boat was NOT coded DSQ (a DSQ is never discardable, even though it scores N+1 like a DNS).
  - Discard the highest candidate score. If the highest appears in more than one candidate race, discard the **latest** race.
  - Bracket that cell in the CSV, e.g. `(8)`.
- total = sum of all R scores (discard included). net = total − discard.

## 5. Rank
Sort by net ascending. For boats with equal net, apply in order:
1. Take each boat's scores with the discarded one removed (R−1 scores, or all R if no discard), sorted best (lowest) to worst. Compare element by element; the first difference decides, lower goes ahead.
2. Still level: compare race R scores (raw, discards counted), lower ahead; then race R−1; ... down to race 1. First difference decides.
3. Still level: lower sail number first.
Ranks are 1..N, never shared. For ties of three or more, sort the whole group using the same rules (compare lists pairwise; it is a lexicographic sort).

## 6. Write series.csv
Beside input.json. Header: `rank,sail,boat,r1,r2,...,rR,total,net`. One row per boat (all N), in rank order. Race cells are plain integers, except the discarded one is `(n)`. If a boat name contains a comma or a double quote, wrap it in double quotes (double any inner quotes). No spaces after commas, no blank trailing lines of junk.

Example row with 5 races: `1,12,Gull,3,(9),1,2,4,10,...` — total is the sum of all five including the bracketed one, net is total minus it.

## Final check before writing
- Row count = N; each row has R race cells plus total and net.
- Exactly one bracketed cell per row if R >= 4, none otherwise; never on a DSQ race.
- total/net re-added once more for each boat.
- Tied nets were separated using the rules above, not by input order.
