---
name: bakeoff-scores
description: Turns baking-contest judge score sheets (input.json with entries and six judges' 0-100 scores) into a ranked scoreboard.csv and podium.json, using trimmed averages, shared ranks and unranked late entries. Use when asked to tally, score or rank bake-off or baking-competition entries from judges' sheets, or to work out the podium or winners.
---

# Bake-off scores

Turn the judges' sheets in `input.json` into a scoreboard. Write exactly two files beside `input.json`: `scoreboard.csv` and `podium.json`. Do not change `input.json` and do not leave any other files behind.

## Input

- `entries`: array of `{entry, baker, late}`. Entry names are unique and case-sensitive; `late` is a boolean.
- `scores`: array of `{judge, entry, points}`. Six judges; each scores every entry once with whole points 0–100.

## Scoring

1. Take the entry's six scores. Set aside **one** highest and **one** lowest score. If several judges share the highest (or lowest) value, set aside only one copy — the other copies stay in. (Write the six in ascending order and keep the 2nd to 5th.)
2. Average the remaining four.
3. Round **once** to a whole number, **exact halves up** (80.5 → 81, 80.25 → 80, 80.75 → 81). Not banker's rounding, not truncation.

Example: 88, 91, 74, 91, 80, 62 → drop one 91 and the 62 → 88 + 74 + 91 + 80 = 333 → 83.25 → **83**.

## Ranking

- **Late entries** (`late: true`) get a score but no rank and no podium place.
- Rank the other entries by **rounded** score, highest first. Equal rounded scores share a rank even when their unrounded averages differ (83.0 and 83.25 both show 83 and tie).
- Shared ranks skip the following places: 90, 85, 85, 80 → ranks 1, 2, 2, 4 (not 1, 2, 2, 3).

## Outputs

### scoreboard.csv

- Header exactly: `rank,entry,baker,score` (`baker` copied from the entry, `score` the rounded score).
- Ranked entries first in rank order; entries sharing a rank in ascending ASCII order of entry name (code-point comparison, not input order).
- Then late entries, in ascending ASCII order of entry name, with an **empty** rank cell (e.g. `,plum-galette-3a,casey,91`).

### podium.json

An object with exactly the keys `gold`, `silver`, `bronze`: arrays of the entry names holding rank 1, 2 and 3, in scoreboard order. A key holds `[]` when nobody has that rank — e.g. two entries tied at rank 1 → `gold` has both, `silver` is `[]`.

## How to work it out

You cannot run commands, scripts or programs, so work by hand, carefully, in your own reasoning. Do not create helper or scratch files in the folder.

1. For each entry, gather its six scores from `scores` (match on `entry`), and check there are exactly six.
2. Write them in ascending order, strike the first and the last, and add the middle four.
3. Divide the sum by 4 by hand: the remainder 0, 1, 2 or 3 means .00, .25, .50 or .75. Round .50 and .75 up, .00 and .25 down.
4. Put late entries aside. Sort the others by rounded score, highest first, and assign ranks: an entry's rank is 1 + the number of entries with a strictly higher rounded score.
5. Write both files, then re-read them against the rules (tied ranks, skipped places, ASCII order within ties, late entries last with an empty rank, empty podium arrays).
