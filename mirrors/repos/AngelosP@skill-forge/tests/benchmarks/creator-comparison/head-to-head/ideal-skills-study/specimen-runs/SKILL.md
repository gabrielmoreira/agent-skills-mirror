---
name: specimen-runs
description: Plans a laboratory's analyser runs from a specimen reception log (input.json with runSize and specimens of {specimen, test, priority, volumeUl, collectedMinute, arrivedMinute, chilled}), rejecting duplicate, low-volume and unstable specimens, and writes specimen-log.csv and run-summary.json. Use when asked to check lab specimens and batch them into chemistry or haematology analyser runs.
---

# Specimen runs

Check and batch every specimen in `input.json`. Write exactly two files beside it, `specimen-log.csv` and `run-summary.json`. Do not change `input.json` and do not leave any other files behind. Ward, clinician, cap colour and calibration change nothing.

## Step 1: check each entry, in listed order

Give each entry at most one reason, the **first** that applies in this order:

1. **duplicate:** its ID (case-sensitive) already appeared on an **earlier** entry, whatever happened to that entry (even if it was rejected). The first appearance is checked normally.
2. **low-volume:** volumeUl below the minimum. Minimum: chem 200, hema 100; **stat** specimens need only half (chem 100, hema 50). Exactly the minimum is fine.
3. **unstable:** age = arrivedMinute − collectedMinute is above the limit. Limit: chem 120, hema 240. **Chilled chem** → 240. Chilling does nothing for hema. Exactly the limit is fine.

A rejected specimen takes no place in any run.

## Step 2: queue and batch, separately for chem and hema

1. Queue the accepted specimens of that test: **all stat before all routine**; then arrivedMinute earliest first; same minute → ID in ascending ASCII order (not logged order).
2. Cut the queue into runs of runSize: first runSize → run 1, next → run 2, … Labels `chem-1`, `chem-2`, `hema-1`: numbering restarts for each analyser.
3. A full run always goes ahead. A short **final** run goes ahead only if it holds at least one stat specimen; otherwise every specimen in it is **held** and that run is not counted.

## Output

`specimen-log.csv`: header `specimen,status,run,reason`, one row per entry in **input.json order** (duplicates get their own rows). status `run`/`held`/`rejected`; run is the label or empty; reason is the rejection reason or empty.

`run-summary.json`, with keys in this order:

```
{"runs": {"chem": C, "hema": H}, "held": N, "rejected": {"duplicate": a, "low-volume": b, "unstable": c}}
```

C and H count runs that go ahead (0 if none); all counts include zeros.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Make one line per entry: ID, test, priority, volume vs its minimum, age vs its limit, reason.
2. Write each analyser's queue explicitly in order, then mark the runs and the held tail.
3. Fill the log in the original order and check the counts against it.
