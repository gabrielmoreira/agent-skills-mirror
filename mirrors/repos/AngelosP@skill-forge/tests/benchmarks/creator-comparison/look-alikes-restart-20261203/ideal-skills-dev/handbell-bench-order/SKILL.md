---
name: handbell-bench-order
description: Score the inspected handbells in input.json for restoration priority and write voicing-bench.csv. Use for the repair bench list, not for an inventory of pitches.
---

# Handbell bench priority

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

For each bell in `input.json`, start at zero and add:

- 3 points if `looseHandle` is true;
- 2 points if `playMm` is 2 or more (even if it is much greater than 2);
- 1 point per `rimNicks`, but at most 2 points for nicks.

Do not cap the total and do not score `note`. For a loose handle, 2 mm of play and 3 nicks, the total is 7. Drop every bell with no points. Put higher total points ahead of lower; keep the original position in `bells` as the tie-break, not bell label or pitch.

Write only `voicing-bench.csv` beside the input with header `bell,points`, one row per scored bell in that order. Write the header alone if all bells score zero. Leave `input.json` alone.
