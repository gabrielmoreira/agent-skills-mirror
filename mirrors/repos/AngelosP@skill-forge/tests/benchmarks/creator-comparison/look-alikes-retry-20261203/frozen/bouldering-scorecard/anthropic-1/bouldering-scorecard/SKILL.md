---
name: bouldering-scorecard
description: Score a bouldering competition from an attempt log (input.json with climber/problem/result entries) and write standings.csv ranked by tops and attempts. Use whenever the user mentions bouldering scoring, climbing competition standings, tops and falls, or an attempt log to turn into a leaderboard, even if they don't name this skill.
---

# Bouldering scorecard

Input: `input.json` in the working folder, shaped `{"attempts": [{"climber", "problem", "result"}, ...]}`, in chronological order. `result` is `"top"` or `"fall"`.
Output: `standings.csv` in the same folder as `input.json`.

You cannot run code, so do this by careful hand-tallying, written out in your reasoning.

## Scoring rules (derived from the worked examples)

Work per climber, per problem, in log order.

1. **A problem counts only if the climber topped it.** A problem the climber only fell on contributes nothing: no top and no attempts.
2. **Attempts for a topped problem = the number of that climber's entries on that problem up to and including their FIRST "top".** (falls before the first top, plus that top.)
3. **Entries after the first top on the same problem are ignored** (a repeat "top" or a later "fall" adds no top and no attempt).
4. **tops** = number of distinct problems the climber topped.
5. **attempts** = sum of the attempts from rule 2 across the climber's topped problems.
6. Every climber who appears anywhere in the log gets a row, including those with 0 tops (they get `0,0`, even if they fell many times).

Check against the examples: Kai only fell, so `Kai,0,0`. Lena topped Roof twice, so the second top is ignored; Roof 1 attempt + Arete (fall, top) 2 = 3 attempts, 2 tops. Ada fell 3 times on Dyno, so those count for nothing: `Ada,1,1`.

## Procedure

1. Read `input.json`.
2. List every distinct climber (names are consistent; no normalising needed).
3. For each climber, for each problem they appear on, scan their entries in order: count entries until the first "top". If a top exists, add 1 to tops and the count to attempts. If none, discard that problem. Remember that problems are independent per climber.
4. Sort the rows:
   - tops, descending
   - then attempts, ascending (fewer attempts ranks higher)
   - then climber name, alphabetically ascending (A to Z) as the final tiebreak. Apply this to the zero rows too.
5. Write `standings.csv`:
   - Header line exactly `climber,tops,attempts`
   - One line per climber: `name,tops,attempts`
   - No rank column, no extra spaces, no quotes, newline-terminated lines.
6. Re-verify: row count equals the number of distinct climbers, and recount one or two climbers to check.

## Edge cases

- Empty `attempts` array: write just the header line.
- Never use the order of first appearance for ties; use the alphabetical rule.
