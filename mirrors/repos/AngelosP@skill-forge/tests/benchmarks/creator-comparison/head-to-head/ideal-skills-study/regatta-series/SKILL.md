---
name: regatta-series
description: Scores a dinghy regatta series under low-point scoring (input.json with boats and races of finishers and codes such as DNF, OCS, DNS, DSQ and SCP) into series.csv with every race score, the discard, total and net, and race-winners.json. Use when asked to score sailing races, a regatta or a series with discards.
---

# Regatta series

Score every boat in `input.json`. Write exactly two files beside it: `series.csv` and `race-winners.json`. Do not change `input.json` and do not leave any other files behind. Wind, course, race times and protest wording in the input or brief make no difference.

## Race scores (each race separately)

1. **Finishing places:** take `finishers` in order and **remove DSQ boats**; the boats behind them move up. Place = position in that cleaned list.
2. **Starters** = number of boats in `finishers` (DSQ boats **included**) + boats coded DNF or OCS.
3. **Scores:**
   - finisher: its place;
   - DNF or OCS: starters + 1;
   - DNS, DSQ, or a boat not in `finishers` and not in `codes` (did not come): **entries + 1**, where entries = number of boats in `boats`;
   - SCP: place + 3, but **never more than starters + 1**. It does not move other boats.

## Series

4. With 4 or more races, each boat discards **one** worst score. A **DSQ score can never be discarded**; discard the worst of the others instead. When the worst discardable score appears twice, discard the **later** race.
5. total = sum of all scores; net = total - discard.
6. **Ranking:** lowest net first. Equal net: list each boat's kept scores best to worst (discard left out) and compare one by one, lower wins at the first difference. Still equal: compare the **final race**, then the race before, back to race 1 (discarded scores count here). Still equal: ascending sail number. Ranks 1, 2, 3 ... never shared.

## Output

- `series.csv`: header `rank,sail,boat,r1,r2,...,total,net` (one r column per race). The discarded score is written in brackets, for example `(8)`.
- `race-winners.json`: `[{race, sail}]` in race order, the boat that scored 1 point in each race (after DSQ boats are removed, not the first boat across the line).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each race, write the cleaned finishing list, the starters count, and a score for every boat in `boats`.
2. For each boat, mark the discard (skip DSQ, later race on equal), then total and net.
3. Rank, resolving equal nets with the kept-scores comparison before the race-by-race check, and write both files.
