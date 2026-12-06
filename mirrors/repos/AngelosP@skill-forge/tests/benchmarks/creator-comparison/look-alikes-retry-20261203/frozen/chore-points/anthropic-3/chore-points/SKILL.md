---
name: chore-points
description: Score a shared house's weekly chore chart. Use whenever you are asked to read an input.json with housemates, chores (chore -> points) and a day/who/chore log and write chore-points.csv with each housemate's weekly points. Works by hand-calculation only; no scripts needed.
---

# chore-points

Read `input.json` (in the working folder) and write `chore-points.csv` beside it. You cannot run code, so work through the steps below carefully and write the file yourself.

The scoring rules below were derived from worked examples and reproduce all of them. Follow them exactly, even where they look odd.

## Rules

Go through `log` in the order given (array order, not day order).

1. **Duplicate rule.** An entry counts only if no earlier entry in the log has the same `day` AND the same `chore` (regardless of who). The first logger of a chore on a given day gets the credit. Later entries for that same day+chore are worth 0, whether by another housemate or by the same housemate repeating it. The same chore on different days counts separately.
2. **Base points.** A counted entry earns the chore's points from `chores`.
3. **Weekend bonus.** A counted entry whose day is `Sat` or `Sun` earns +1 extra point. Weekdays (Mon–Fri) get no bonus. An uncounted (duplicate) entry gets no bonus either.
4. A housemate's score is the sum of their counted entries. Housemates with no counted entries score 0 and still appear.

## Procedure

1. Read input.json. Note the order of `housemates`; you need it for tie-breaking.
2. Make a worked list: for each log entry in order, write `day, who, chore, counted?, points`. Check "counted?" by looking at the earlier entries in your list for the same day+chore.
3. Add up the points per housemate. Include every name in `housemates`.
4. Sort by points descending. Break ties by the position in the `housemates` array (earlier first). Do NOT sort alphabetically or by log order.
5. Write `chore-points.csv`.

## Output format

```
housemate,points
<name>,<integer>
```

- Header line exactly `housemate,points`, then one line per housemate, all housemates included.
- Plain integers, no quotes, no extra columns, no blank lines in the middle; end with a single newline.
- Chore names may contain spaces (e.g. "fridge clean"); match them exactly when looking up points.

## Worked check (example)

Chores: laundry 2, hallway 1, fridge clean 3. Log: Mon Gabi laundry, Mon Gabi laundry (duplicate, 0), Wed Hari fridge clean (3), Fri Kit hallway (1), Sat Kit laundry (2+1=3), Sun Gabi hallway (1+1=2). Gabi = 2+2 = 4, Kit = 4, Hari = 3, Nina = 0. Housemates order Nina, Kit, Hari, Gabi, so Kit and Gabi tie and Kit goes first:

```
housemate,points
Kit,4
Gabi,4
Hari,3
Nina,0
```

Before finishing, re-verify totals once by re-adding each person's counted entries.
