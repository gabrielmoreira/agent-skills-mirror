---
name: chore-points
description: Score a shared house's weekly chore chart. Use whenever an input.json has housemates, chores (chore -> points) and a chore log of {day, who, chore}, and a chore-points.csv leaderboard must be written beside it. Works by hand-calculation only, no code execution needed.
---

# chore-points

Read `input.json` (in the working folder) and write `chore-points.csv` next to it. You can't run code, so compute by hand, carefully.

## Scoring rules

These rules were derived from the worked examples and reproduce all of them.

1. **One credit per chore per day.** For each (day, chore) pair, only the FIRST log entry (in array order) earns points. Any later entry for the same day and chore is worth 0, whether it is by a different housemate (they were beaten to it) or by the same one (a duplicate entry). The same chore on a different day is a separate credit.
2. **Credited entry value** = the chore's points from `chores`. If the day is `Sat` or `Sun`, add a weekend bonus of +1 to that credited entry.
3. A housemate's score is the sum of their credited entries. Housemates with no credited entries score 0 and still appear.

Check against Example 1: Zara's Tue recycling was first (1), Iris's was second (0). Zara = 1 + (hoovering 3 + 1 Sat) = 5; Iris = bathroom 4 = 4; Milo = 3.

## Procedure

1. Read input.json. Note the housemates order (needed for tie-breaks) and the chore points.
2. Walk the log top to bottom. Keep a list of (day, chore) pairs already credited. For each entry: if its (day, chore) is already listed, skip it; otherwise add it to the list and add points (+1 if Sat/Sun) to `who`.
3. Write out a tally for every housemate, including zeros.
4. Sort by points descending. Break ties by the order the names appear in the `housemates` array (earlier first). Do not sort alphabetically or by log order.
5. Write `chore-points.csv`:
   ```
   housemate,points
   Name,score
   ```
   Header line first, one row per housemate, plain integers, comma-separated, no spaces, no quotes (unless a name contains a comma), newline after each line.
6. Re-read your tally against the log once to verify before finishing. Chore names may contain spaces (e.g. "fridge clean"); match them exactly.
