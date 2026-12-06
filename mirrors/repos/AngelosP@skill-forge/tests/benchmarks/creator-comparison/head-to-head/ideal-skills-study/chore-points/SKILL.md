---
name: chore-points
description: Scores a shared house's weekly chore chart (input.json with housemates, chores mapping each chore to points, and a log of {day, who, chore}) and writes chore-points.csv. Use when asked to total up housemates' chore points for the week.
---

# Chore chart points

Score the week from `input.json`. Write exactly one file beside it, `chore-points.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Once per day:** a chore scores at most once per day. Only the **earliest** log entry for that chore on that day scores (whoever logged it); later entries for the same chore on the same day score nothing. The same chore on a different day scores again.
2. **Points:** the chore's value from `chores`. On **Sat or Sun** it scores **one point more** (value + 1). Fri is a weekday. Weekend points are not doubled.
3. Every housemate is listed, with `0` if they scored nothing.
4. **Order:** most points first. Equal points keep the sequence of the `housemates` list (not name order, not who logged first).

## Output

`chore-points.csv`: header `housemate,points`, one row per housemate.

## Worked example

Housemates Dev, Cass, Ben, Ewan; dishes 2, stairs 2, windows 5. Mon Ewan windows 5. Tue Cass dishes 2. Thu Dev dishes 2. Sat Dev stairs 3. Sun Ben stairs 3. Sun Dev stairs (repeat that day) 0. Sun Ben dishes 3. Totals Ben 6, Dev 5, Ewan 5, Cass 2, so the rows are Ben, Dev, Ewan, Cass (Dev before Ewan by list sequence).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Go down the log, marking each entry as scoring or a same-day repeat.
2. Write each scoring entry's points and add per housemate.
3. Order and write the file.
