---
name: telescope-slots
description: Build a nightly observatory observing schedule from input.json (nightMinutes plus requests with target, priority 1-3, minutes). Writes observing-plan.csv and not-scheduled.json beside input.json. Use whenever asked to schedule, plan, slot, or allocate telescope/observing time from such a file, even if the skill is not named.
---

# telescope-slots

You cannot run code, so do this by hand, carefully. Read `input.json` (in the working folder), then write two files next to it.

## Algorithm

1. Number the requests 1..N in the order they appear in the file (submission order).
2. Build a processing order: all priority 1 requests first, then priority 2, then priority 3. Within the same priority keep submission order. (Lower number = more important. Never reorder by minutes or name.)
3. Set `used = 0`. Go through the processing order one request at a time:
   - If `used + minutes <= nightMinutes`, schedule it: start = `used`, end = `used + minutes`, then `used = end`. Exactly filling the night is allowed.
   - Otherwise skip it (it goes in not-scheduled) and **keep going**: a later, shorter request may still fit. Skipping never stops the loop, and `used` is unchanged by a skip.
4. Double-check by re-adding: the last end must be <= nightMinutes, and the plan rows must be contiguous (first start 0, each start equals the previous end).

## Output files

**observing-plan.csv** — header `target,start,end`, then one row per scheduled request in the order they were scheduled (priority order, then submission order). No spaces after commas; quote a name with double quotes only if it contains a comma or quote. Newline after each line. If nothing is scheduled, the file is just the header line.

**not-scheduled.json** — a JSON array of skipped target names as strings, in **original submission order** (not priority order). Use 2-space indentation, one name per line, e.g.
```json
[
  "Arcturus",
  "Mizar",
  "Spica"
]
```
If nothing was skipped write `[]`.

## Worked check

Night 200; Capella P1 80, Arcturus P2 60, Mizar P3 70, Sirius P1 90, Spica P2 40, Polaris P3 30.
Processing order: Capella, Sirius, Arcturus, Spica, Mizar, Polaris.
Capella 0-80, Sirius 80-170, Arcturus (230) skip, Spica (210) skip, Mizar (240) skip, Polaris 170-200 fits.
Plan: Capella, Sirius, Polaris. Not scheduled, in submission order: Arcturus, Mizar, Spica (Mizar before Spica because it was submitted earlier, despite Spica's higher priority).

Another: night 300; M31 P2 120, NGC 7000 P1 90, Vega P3 60, M42 P1 100. Order: NGC 7000, M42, M31, Vega. 0-90, 90-190, M31 skipped (310), Vega 190-250 still fits after the skip. Not scheduled: ["M31"].

Every target must appear in exactly one of the two files.
