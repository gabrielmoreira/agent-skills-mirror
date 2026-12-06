---
name: swim-heats
description: Seed swimmers for one event at a club swimming gala into heats and lanes, from input.json (lanes, swimmers with name and entry time or null) to heats.csv. Use whenever the user asks for heat sheets, lane draws, seeding or heats for swimmers, even if they don't say "seed".
---

# Swim heat seeding

Read `input.json` in the working folder and write `heats.csv` beside it. You cannot run code, so work through the steps by hand and write the file with the Write tool. Check your work at the end, because small ordering slips are the usual failure.

## Input
`{"lanes": L, "swimmers": [{"name": ..., "entry": seconds or null}, ...]}`. Let N be the number of swimmers.

## Steps

1. **Rank swimmers fastest to slowest.**
   - Sort by entry ascending (a lower time is faster).
   - Swimmers with `null` entry (no time, "NT") rank after every timed swimmer.
   - Break ties, including ties among NT swimmers, by name in alphabetical order (A first, case-insensitive).
   - Number the ranked list 1..N.

2. **Split into heats.**
   - Number of heats H = ceil(N / L).
   - The last heat (highest number) holds the fastest swimmers. Slower swimmers go in earlier heats, so heat 1 is the slowest.
   - Every heat is full (L swimmers) except heat 1, which gets the remainder: N − L×(H−1) swimmers. If N divides evenly, all heats are full.
   - Take swimmers from the ranked list: the fastest L go to heat H, the next L to heat H−1, and so on. Heat 1 gets the slowest ones left over.

3. **Assign lanes inside each heat (center-out).**
   - Rank the swimmers within the heat fastest to slowest (the same order as the overall ranking).
   - Lane order: start at lane c = ceil(L/2), then alternate to the right and left: c, c+1, c−1, c+2, c−2, ... Stop when you have used k lanes, where k is the number of swimmers in that heat.
   - The fastest swimmer in the heat gets the first lane in this order, the second fastest gets the second, and so on.
   - Lane orders for reference: L=6 → 3,4,2,5,1,6. L=5 → 3,4,2,5,1. L=8 → 4,5,3,6,2,7,1,8. L=4 → 2,3,1,4.
   - A short heat uses only the first k lanes of the order. For L=6 and k=3 the lanes are 3,4,2. For L=5 and k=3 they are also 3,4,2.

4. **Write `heats.csv`.**
   - Header line exactly: `heat,lane,swimmer,entry`
   - One row per swimmer, sorted by heat ascending, then lane ascending (not by speed).
   - `entry` is the whole number of seconds, or `NT` when the entry was null.
   - If a name contains a comma or quote, wrap it in double quotes (doubling any inner quotes). Otherwise write it plainly.
   - Use plain newlines, no blank lines, no extra columns.

5. **Verify** before finishing: the row count equals N; every name appears exactly once; no lane repeats within a heat; lanes are within 1..L; heat 1 is the slowest and the last heat the fastest.

## Worked check (L=5, 8 swimmers)
Ranked: Owen 29, Zoe 30, Cara 31, Dev 32, Hana 32 (Dev before Hana alphabetically), Pia 34, Gina NT, Lara NT (Gina before Lara).
H=2. The last heat holds the 5 fastest: lanes 3,4,2,5,1 → Owen 3, Zoe 4, Cara 2, Dev 5, Hana 1. Heat 1 holds Pia, Gina, Lara: Pia 3, Gina 4, Lara 2.
Output rows are then ordered by lane: `1,2,Lara Diaz,NT`, `1,3,Pia Clark,34`, `1,4,Gina Moss,NT`, then heat 2 lanes 1 to 5.

If N is 0, write only the header line.
