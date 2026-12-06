---
name: bouldering-scorecard
description: Score a bouldering competition from an attempt log. Use whenever a task gives input.json with an "attempts" array of {climber, problem, result} (result "top" or "fall") and asks for standings.csv with climber,tops,attempts, or any bouldering/climbing ranking, scorecard or standings request of this shape. Works by hand, no code execution needed.
---

# Bouldering scorecard

Read `input.json`, write `standings.csv` in the same folder. Do the counting by hand, carefully, per climber.

## Scoring rules

These rules were derived from the worked examples; follow them exactly.

1. **Climbers**: every climber appearing anywhere in the log gets one row, including those who never topped anything.
2. **Tops**: the number of distinct problems the climber topped. A problem counts once, however many "top" entries repeat for it (a climber logged topping the same problem twice still gets 1 for it).
3. **Attempts** ("attempts to top"): for each problem the climber topped, count their entries on that problem in log order up to and including their FIRST "top". Sum these over topped problems. Ignore everything on a problem after the first top (repeat tops, later falls). Ignore ALL entries on problems the climber never topped: falls there count nothing. So a climber with no tops has attempts 0.
4. Log order is the order in the array; do not reorder it before counting.

Worked check: Lena logs Roof top, Roof top, Arete fall, Arete top. Roof: 1 attempt (second top ignored). Arete: 2. Tops 2, attempts 3.
Another: Ada logs Crimp top, then Dyno fall x3 and never tops Dyno. Tops 1, attempts 1.

## Procedure

1. Read input.json. List the distinct climbers.
2. For each climber, go through their entries grouped by problem, in log order. Per problem: count entries until the first "top"; if there is a top, add 1 to tops and add that count to attempts; if no top, contribute nothing.
3. Sort rows:
   - tops, descending
   - then attempts, ascending (fewer is better)
   - then climber name, alphabetical ascending (A to Z) for full ties
   Example: tops 2/attempts 3 ties sort Bea, Lena, Tomas; zero-top climbers Felix, Ines sort alphabetically at the bottom.
4. Write `standings.csv`:
   - first line exactly `climber,tops,attempts`
   - one line per climber: `Name,tops,attempts`
   - plain integers, no spaces, no quotes, no rank column, newline-terminated lines
   - use names exactly as spelled in the input
5. Re-verify: row count equals distinct climbers; each climber's tops is no greater than the number of distinct problems; each attempts is at least tops when tops > 0; sort order is correct.

## Edge cases

- Empty attempts array: file contains only the header line.
- Climber with only falls: row `Name,0,0`.
- Do not write any other files or commentary into the CSV.
