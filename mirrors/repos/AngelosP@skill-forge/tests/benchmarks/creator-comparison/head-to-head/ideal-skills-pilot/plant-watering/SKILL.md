---
name: plant-watering
description: Lists which house plants need watering today (input.json with today and plants of {plant, lastWatered, everyDays}) in watering-due.csv with how many days each is overdue. Use when asked which plants are due or overdue for watering.
---

# Plant watering

List the plants due today from `input.json`. Write exactly one file beside it, `watering-due.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Days since watering** = `today − lastWatered`.
2. **Due** when the days since watering are **at least** `everyDays`. A plant whose days since watering equal `everyDays` exactly is due today. Plants that are not due are left out.
3. **overdue_days** = days since watering − `everyDays`. It is 0 when the plant is due exactly today.
4. **Never watered** (`lastWatered` is null): always due, with `overdue_days` left **empty**.
5. **Order:**
   1. All never-watered plants come first, among themselves in plant-name order. Do not order them by `everyDays`.
   2. Then the other due plants, most overdue first.
   3. Plants with equal overdue_days go in plant-name order, not input order.

## Output

`watering-due.csv` has the header `plant,overdue_days` and one row per due plant. A never-watered plant's row ends with a comma (`Orchid,`).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each plant, write down the days since watering, whether it is due, and its overdue_days.
2. Write the never-watered plants first, by name.
3. Then write the rest, from the largest overdue_days to the smallest, by name within equal values.
