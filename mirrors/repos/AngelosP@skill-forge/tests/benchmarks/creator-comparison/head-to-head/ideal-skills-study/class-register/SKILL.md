---
name: class-register
description: Summarises a class register of daily P/L/A/E marks per pupil (input.json with register of {pupil, marks}) and writes register-summary.csv with present, absent and longest absence run, plus absence-alerts.json listing pupils to follow up. Use when asked to summarise attendance registers or flag pupils with runs of absences.
---

# Class register

Summarise every pupil in `input.json`. Write exactly two files beside it, `register-summary.csv` and `absence-alerts.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **present** = number of `P` plus number of `L` (late counts as present).
2. **absent** = number of `A` only.
3. **E** (authorised absence) is neither present nor absent.
4. **longest_absence** = the longest run of `A` marks in a row. An `E` inside a run is **transparent**: it neither breaks the run nor adds to it. `P` or `L` break a run.
   - `AEAA` → 3, `AAEA` → 3, `AEAPAA` → 2, `AAAPAA` → 3.
5. **Alert** a pupil when their longest_absence is **3 or more** (total absences do not matter).

## Output

`register-summary.csv` has the header `pupil,present,absent,longest_absence` and one row per pupil in register order.

`absence-alerts.json` is a JSON array of pupil names (strings) for the alerted pupils, sorted by longest_absence, longest first; equal runs by name in ascending ASCII order. Use `[]` if nobody is alerted.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

For each pupil:

1. Count P+L and A.
2. Delete the E letters from the string, then find the longest block of consecutive A.
3. Flag if that block is 3 or longer.

Then sort the flagged names.
