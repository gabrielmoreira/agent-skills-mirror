---
name: telescope-slots
description: Fills a night of telescope time from observing requests (input.json with nightMinutes and requests of {target, priority, minutes}) and writes observing-plan.csv with start and end minutes plus not-scheduled.json. Use when asked to plan or schedule an observatory's night from user requests.
---

# Telescope slots

Schedule the requests in `input.json`. Write exactly two files beside it, `observing-plan.csv` and `not-scheduled.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Order to try:** priority 1 first, then 2, then 3. Within the same priority keep the **submitted order** (not shortest first, not by name).
2. Start at minute 0. Try each request in that order: if current time + minutes ≤ nightMinutes (ending **exactly** at nightMinutes fits), schedule it from the current time to current time + minutes and move the current time to its end.
3. If it does not fit, **skip it and keep going**: later, shorter requests may still fit.

## Output

`observing-plan.csv`: header `target,start,end`, the scheduled requests in the order they were scheduled, start and end as whole minutes.

`not-scheduled.json`: a JSON array of the skipped targets in their **submitted order** (their order in `input.json`, not the order they were tried); `[]` if none.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Rewrite the requests grouped by priority, each group in submitted order.
2. Keep a running time; for each request check the sum against nightMinutes.
3. Collect the skipped ones, then re-order them as they appear in `input.json`.
