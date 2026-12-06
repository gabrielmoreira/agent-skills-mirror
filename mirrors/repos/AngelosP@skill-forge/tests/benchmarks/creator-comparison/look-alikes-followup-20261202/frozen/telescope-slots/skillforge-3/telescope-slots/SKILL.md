---
name: telescope-slots
description: "Use this skill for building a night's observing schedule from an observatory's list of requests: fitting prioritized target requests into the dark period, producing an ordered plan with start/end minutes and a list of requests that did not fit. Matches asks like 'schedule tonight's observing requests', 'which targets fit in the night', or 'make the observing plan from input.json'. Not for general calendar or meeting scheduling."
---

# Telescope slots

Turn `input.json` into `observing-plan.csv` and `not-scheduled.json`, written beside `input.json`. Do it by reading and writing files only; no commands are needed.

## Input

`input.json`: `{"nightMinutes": N, "requests": [{"target", "priority", "minutes"}, ...]}`.
- `priority` is 1, 2 or 3 (1 = most important). `minutes` is the requested observing time. Targets are unique.
- Array order is submission order. Keep it; it matters.

## Algorithm

1. Number the requests 0..k-1 in submission order.
2. Make a processing order: sort by `priority` ascending (1, then 2, then 3); ties keep submission order (lower index first).
3. Set `clock = 0`. For each request in processing order:
   - If `clock + minutes <= nightMinutes`: schedule it with `start = clock`, `end = clock + minutes`, then `clock = end`. Exactly filling the night is allowed.
   - Otherwise: mark it not scheduled and **continue** with the next request. Do not stop; a later, shorter request may still fit in the remaining time. Skipped requests are never retried.
4. Slots are back to back, with no gaps, in processing order.

Edge cases:
- `minutes` of 0: it always fits (when `clock <= nightMinutes`), giving `start = end = clock`. Schedule it.
- `nightMinutes` of 0 or less: nothing with positive minutes fits; all such requests are not scheduled.
- Negative `minutes`: invalid. Treat as not scheduled and mention it in the reply.
- Empty `requests`: write the header-only CSV and `[]`.

## Output

`observing-plan.csv`: header `target,start,end`, then one row per scheduled request in processing order (priority, then submission). Integers only, no spaces after commas, no quotes, LF line endings, trailing newline. If a target name contains a comma or a double quote, wrap it in double quotes and double any inner quote (standard CSV).

`not-scheduled.json`: a JSON array of target-name strings for the skipped requests, in **submission order** (not priority order). Use 2-space indent, one name per line, trailing newline. If none, write `[]`.

## Worked example

`nightMinutes` 200; requests in order: Capella p1 80, Arcturus p2 60, Mizar p3 70, Sirius p1 90, Spica p2 40, Polaris p3 30.

Processing order: Capella, Sirius, Arcturus, Spica, Mizar, Polaris.
- Capella 0-80; Sirius 80-170; Arcturus 170+60=230 > 200 skip; Spica 210 > 200 skip; Mizar 240 skip; Polaris 170-200 fits.

```csv
target,start,end
Capella,0,80
Sirius,80,170
Polaris,170,200
```
```json
[
  "Arcturus",
  "Mizar",
  "Spica"
]
```

## Checks before finishing

- Every request appears exactly once, in the CSV or in the JSON.
- The first start is 0, each start equals the previous end, and the last end is <= `nightMinutes`.
- Priorities in the CSV never decrease down the rows.

If `input.json` is missing or malformed, say so and stop rather than guessing.
