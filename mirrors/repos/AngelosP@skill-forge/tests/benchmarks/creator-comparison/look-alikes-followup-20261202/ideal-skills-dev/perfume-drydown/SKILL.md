---
name: perfume-drydown
description: Select one qualifying blotter per perfume blend from input.json for drydown follow-up and write drydown-shortlist.csv. Use for that shortlist, not for comparing opening intensities.
---

# Drydown follow-up

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

Read `input.json`. Exclude every strip whose `control` is true. Keep a remaining strip for consideration when twice its `dry` value is at least its `opening` value, with no rounding. For example, opening 4 and dry 2 qualifies; opening 5 and dry 2 does not.

For each blend, from the qualifying strips only, select the one with the largest absolute `dry` reading. Do not compare fractions retained or the `opening` readings. For equal `dry` values take the earliest strip label in plain ASCII order, no matter when the strip appears in the input. If none qualifies for a blend, do not list the blend.

Write only `drydown-shortlist.csv` next to the unchanged input with header `blend,strip,dry`. Give the exact blend and strip labels and the chosen strip's `dry` number. List the chosen strips in ascending ASCII order of blend name.
