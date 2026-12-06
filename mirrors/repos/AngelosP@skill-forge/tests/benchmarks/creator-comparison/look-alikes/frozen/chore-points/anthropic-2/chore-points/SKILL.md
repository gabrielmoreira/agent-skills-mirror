---
name: chore-points
description: Score a shared house's weekly chore chart. Use whenever you are asked to read an input.json with housemates, chores (chore -> points) and a day/who/chore log and write chore-points.csv with each housemate's weekly points. Works by hand, with no scripts.
---

# chore-points

Read `input.json` (in the working folder) and write `chore-points.csv` beside it. You cannot run code, so work the scores out by hand, carefully, following the rules below. The rules were derived from worked examples, so follow them exactly.

## Scoring rules

Process the `log` entries in array order (the order they were written down, not day order). Keep a set of "claimed" (day, chore) pairs, empty at the start, and a score of 0 for every housemate.

For each entry:
1. If its (day, chore) pair is already claimed, by anyone, including the same person, the entry earns **0**. A chore can only be credited once per day, to whoever logged it first. Repeats by the same person on the same day also count once.
2. Otherwise claim the pair and award the chore's points from `chores`. If the day is **Sat or Sun**, add **+1** (weekend bonus). Mon-Fri get no bonus.
3. Add the award to `who`'s score.

The same chore on different days is a different pair, so it scores again.

## Output

Write `chore-points.csv` with exactly this shape:

```
housemate,points
Name,score
```

- Header line first, then one row per name in `housemates`. Include housemates with 0 points.
- Sort by points, highest first. Break ties by the order the names appear in the `housemates` array (earlier first). Do not sort tied names alphabetically.
- Plain integers, no quotes, comma separator, one row per line, trailing newline.

## Method

1. Read input.json. Note the housemates order and the chore points.
2. Write out a working table: for each log entry, the day, who, chore, claimed or duplicate, and the points awarded (with bonus).
3. Total per housemate, then recheck the sums.
4. Sort and write the file.

## Check against examples

- Log: Tue Zara recycling (1), Tue Iris recycling (duplicate, 0), Sat Zara hoovering (3+1=4), Fri Iris bathroom (4), Mon Milo hoovering (3). Result: Zara 5, Iris 4, Milo 3.
- Housemates order Nina, Kit, Hari, Gabi, with Kit and Gabi tied on 4: Kit is listed first, and Nina has 0 and is listed last.
