---
name: parcel-lockers
description: Reconstructs a parcel locker bank's history from a courier terminal log (input.json with holdDays, lockers and drop/pickup events), writing locker-log.csv with each parcel's locker, outcome and end day and locker-summary.json with returned parcels, failed pickups and the busiest counter. Use when asked what happened to parcels in apartment or building parcel lockers, which were returned, collected or left waiting.
---

# Parcel lockers

Replay the locker log in `input.json`. Write exactly two files beside it: `locker-log.csv` and `locker-summary.json`. Do not change `input.json` and do not leave any other files behind.

## Input

- `holdDays`: whole number.
- `lockers`: `{locker, size}`, names like `L-7`, sizes S < M < L.
- `events`: `{day, time, type, parcel}`. `type` is `drop` or `pickup`; drops also carry `size`. **The log is not in time order**, so sort it first by day, then time.

## Rules

- **Fit**: a parcel fits a locker of its own size or larger.
- **Allocation**: give the parcel a free locker of the **smallest** size it fits. Among those, use the **lowest number**, compared as a number (L-9 before L-10). If no free locker fits, the parcel goes to the **counter**. The counter has no limit and never returns anything.
- **One moment** = all events with the same day and time. Handle them in this order:
  1. All pickups, in ascending ASCII order of parcel ID.
  2. Counter moves.
  3. All drops, in ascending ASCII order of parcel ID.
- **Counter moves** happen straight after each moment's pickups, and at the start of each day straight after that day's returns.
  - Offer lockers to waiting parcels oldest first: drop day, then time, then parcel ID.
  - A waiting parcel that fits no free locker is skipped; later, smaller parcels can still move. Nothing blocks the queue.
- **Hold**: a parcel placed in a locker on day d can be collected through the end of day d + holdDays.
  - At the start of day d + holdDays + 1, before anything else that day, it is returned and its locker frees.
  - A parcel moved from the counter counts d from the day it was **moved**, not the day it was dropped.
  - Returns happen on every day, including days with no events in the log.
- **Pickups**:
  - From a locker: `collected`; the locker frees.
  - From the counter: `counter`.
  - If the parcel isn't there (already returned, already collected, not yet dropped or never dropped), it is a **failed pickup** and changes nothing.
- **End**: the history ends at the end of the last day that has any event. Do not make returns that fall due after that.

## Outputs

### locker-log.csv

- Header: `parcel,locker,placed_day,outcome,end_day`.
- One row per dropped parcel, in drop order: day, then time, then parcel ID.
- `locker` and `placed_day` are where and when the parcel went into a locker; leave both empty if it never got one.
- `outcome` is one of: `collected`, `counter`, `returned`, `in-locker`, `waiting`.
- `end_day` is the day it was collected or returned; leave it empty for `in-locker` and `waiting`.

### locker-summary.json

An object with exactly these keys:

- `returned`: parcel IDs in the order they were returned; returns on the same day go in ASCII order of parcel ID.
- `failed_pickups`: parcel IDs in the order they were handled, with repeats kept.
- `counter_peak`: the most parcels waiting at the counter, checked after each moment; 0 if none ever waited.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Rewrite the events in time order, grouped into days and moments.
2. Walk day by day, from the first event day to the last, including days with no events. Keep a table of lockers (free, or holding which parcel since which day) and a counter list.
3. At the start of each day:
   1. Return every parcel whose hold has ended (in ASCII order of ID).
   2. Run counter moves.
4. Handle each moment in order: pickups, then moves, then drops. After each moment, note how many parcels are waiting at the counter.
5. At the end, mark what is still in a locker or at the counter. Write both files and re-read them against the rules.
