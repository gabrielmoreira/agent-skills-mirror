---
name: swim-heats
description: Seeds a swimming gala event into heats and lanes (input.json with lanes and swimmers with entry times or null) into heats.csv with heat, lane, swimmer and entry. Use when asked to seed swimmers, draw up heats or assign lanes.
---

# Swim heats

Seed every swimmer in `input.json`. Write exactly one file beside it: `heats.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Seed list:** swimmers with a time, fastest (smallest) first; then swimmers with `entry: null` at the end. Equal times, and the no-time swimmers among themselves, go in ascending ASCII order of **full name** (as written, first name first). Not input order, not surname.
2. **Heats:** the fastest `lanes` swimmers form the **final** (highest-numbered) heat, the next fastest the heat before it, and so on. The slowest leftovers form **heat 1**, which is the short heat.
3. **Lanes inside a heat:** the fastest in that heat swims the centre lane = lanes / 2 rounded up (lane 3 for both 5 and 6 lanes), then lane 4, 2, 5, 1, 6. So with 6 lanes: 3, 4, 2, 5, 1, 6; with 5 lanes: 3, 4, 2, 5, 1. A short heat uses the first part of this pattern.
4. No-time swimmers are shown with entry `NT`.

## Output

`heats.csv` with header `heat,lane,swimmer,entry`, rows ordered by heat, then by lane number (not by seed).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Write the seed list in order.
2. Cut it into groups of `lanes` from the fastest end; number the groups so the fastest group is the last heat.
3. Give each group's swimmers lanes from the centre-out pattern, then sort each heat's rows by lane and write the file.
