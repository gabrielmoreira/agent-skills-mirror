---
name: braille-proof-faults
description: Compare Braille proof cells with their dot templates in input.json and write dot-faults.csv. Use for missing and extra dot positions, not just for finding blank cells.
---

# Braille dot faults

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

Read `input.json`. Walk through `cells` in the given order. Treat the two arrays as sets of dot positions, regardless of the positions' sequence in those arrays.

- Missing positions appear in `template` but not `proof`.
- Extra positions appear in `proof` but not `template`.
- Skip the cell if both lists are empty. Otherwise write one row with the exact `ref` as `cell` and both lists, even if both kinds of fault occur.
- Write each list with the numbers increasing, separated by semicolons without spaces. Use an empty cell when a list has no positions, not a dash or a number. For example, missing dots 5 and 4 and extra dots 6 and 3 become `4;5` and `3;6`.

Write only `dot-faults.csv` next to the unchanged input with header `cell,missing,extra`. Keep the fault rows in the input order.
