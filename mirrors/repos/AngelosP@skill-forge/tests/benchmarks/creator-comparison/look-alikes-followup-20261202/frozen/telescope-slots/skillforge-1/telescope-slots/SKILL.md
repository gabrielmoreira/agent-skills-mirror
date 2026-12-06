---
name: telescope-slots
description: "Use this skill when you need to turn a night's observing requests (targets with priority and requested minutes, plus the length of the dark period) into a time-slotted observing schedule and a list of requests that did not fit. Covers phrases like 'schedule tonight's observing requests', 'build the observing plan', 'which targets don't fit in the dark period'. Not for general calendar or meeting scheduling."
---

# Telescope slots

Build a back-to-back observing plan from `input.json` by priority, and list what was dropped.

## Inputs
- `input.json` in the working folder: `nightMinutes` (number) and `requests`, an array of `{target, priority, minutes}` in submission order. Priority is 1 (highest), 2 or 3. Target names are unique.
- If the file is missing or lacks these fields, say so and stop; do not invent data.

## Algorithm (do it by hand, carefully)
1. Number the requests 0, 1, 2, ... in the order they appear in `requests`.
2. Make a processing order: sort by `priority` ascending (1 first), ties broken by submission number ascending. Never sort by minutes or name.
3. Set `cursor = 0`. Walk the processing order one request at a time:
   - If `cursor + minutes <= nightMinutes`: schedule it with `start = cursor`, `end = cursor + minutes`, then `cursor = end`. Exactly filling the night is allowed.
   - Otherwise skip it (not scheduled) and **keep going**: later, shorter requests may still fit.
4. Never reorder or leave gaps: slots are contiguous, in processing order.
5. Edge rules: `minutes` of 0 fits (start = end) as long as `cursor <= nightMinutes`; a request longer than the whole night is never scheduled; `nightMinutes` of 0 or less schedules only 0-minute requests when `nightMinutes` is 0, otherwise nothing. Do not truncate or split requests.

## Outputs (written beside `input.json`)
- `observing-plan.csv`: header line `target,start,end`, then one line per scheduled request in the order scheduled (priority order, not submission order). Plain integers, comma separated, `\n` line endings, trailing newline. If a target name contains a comma or quote, wrap it in double quotes (double any inner quote). No scheduled requests gives just the header line.
- `not-scheduled.json`: a JSON array of the skipped target names as strings, in **submission order** (not priority order), pretty-printed with 2-space indent, one name per line, trailing newline. If none, write exactly `[]`.

Overwrite both files if they exist. Every request must appear in exactly one of the two outputs; check that the counts add up.

## Worked example
`nightMinutes` 200; requests in order: Capella p1 80, Arcturus p2 60, Mizar p3 70, Sirius p1 90, Spica p2 40, Polaris p3 30.
- Processing order: Capella, Sirius, Arcturus, Spica, Mizar, Polaris.
- Capella 0-80, Sirius 80-170; Arcturus would end at 230 (skip); Spica 210 (skip); Mizar 240 (skip); Polaris 170-200 fits.

```csv
target,start,end
Capella,0,80
Sirius,80,170
Polaris,170,200
```
`not-scheduled.json` (submission order):
```json
[
  "Arcturus",
  "Mizar",
  "Spica"
]
```

## Limits
No commands are needed or available; compute by hand and re-check the sums before writing.
