---
name: swim-heats
description: Seed swimmers for one event at a club swimming gala into heats and lanes. Use whenever you are given an input.json with "lanes" and "swimmers" ({name, entry} with entry seconds or null) and asked to produce heats.csv, seeding, heat sheets or lane draws. Works by hand, no code needed.
---

# Swim heat seeding (manual procedure)

Read `input.json` (`lanes`, `swimmers[{name, entry}]`). Write `heats.csv` in the same folder. Do the work by careful reasoning and file read/write only.

## Step 1: Rank swimmers fastest to slowest
Build one ranked list:
1. Swimmers with a time, by entry ascending (smaller seconds = faster).
2. Ties on time: by name ascending, plain string comparison of the full name (e.g. "Finn Avery" < "Ivan Petrov" < "Nora Eads", "Dev Anand" < "Hana Ito"). Do NOT use input order or surname.
3. Swimmers with null entry come after all timed swimmers (treated as slowest), sorted among themselves by name ascending.

## Step 2: Split into heats
Let N = number of swimmers, L = lanes. Heats are filled with full L swimmers from the fast end of the ranking; the leftover (N mod L, if not 0) forms the partial heat, which is **heat 1**. Slowest swimmers swim first, so:
- Heat 1 = the slowest (N mod L) swimmers (or the slowest L if N divides evenly).
- Then each following heat takes the next-faster block of L swimmers.
- The last heat is the fastest and always full.
Total heats = ceil(N / L). Example: 9 swimmers, 6 lanes → heat 1 has 3 (slowest), heat 2 has 6. 10 swimmers, 6 lanes → 4 and 6. If N ≤ L there is a single heat 1.

## Step 3: Assign lanes inside each heat
Lane priority order (center-out): let c = ceil(L/2). Sequence is c, c+1, c-1, c+2, c-2, c+3, c-3, … skipping any lane outside 1..L.
- L=5: 3,4,2,5,1
- L=6: 3,4,2,5,1,6
- L=8: 4,5,3,6,2,7,1,8

Within a heat, take swimmers fastest first (using the Step 1 ranking) and give them the lanes in priority order, using only as many lanes as the heat has swimmers (a 3-swimmer heat uses the first 3 lanes of the sequence, e.g. L=6 → lanes 3,4,2). The fastest in the heat gets the first lane, etc.

## Step 4: Write heats.csv
- Header exactly: `heat,lane,swimmer,entry`
- One row per swimmer, ordered by heat ascending then lane ascending (not by speed).
- `entry` is the integer seconds, or `NT` when entry is null.
- Names written as-is, no quotes, no blank trailing lines beyond a final newline.

## Worked check (L=6, 9 swimmers, times 31,33,34,35,36,38,39,41,44)
Slowest 3: 39,41,44 → heat 1: 39 lane 3, 41 lane 4, 44 lane 2 → rows `1,2,…44`, `1,3,…39`, `1,4,…41`.
Heat 2: 31→3, 33→4, 34→2, 35→5, 36→1, 38→6.

## Before finishing
Verify: every swimmer appears exactly once; each heat has no repeated lane; heat 1 holds the slowest/NT swimmers; row count = N.
