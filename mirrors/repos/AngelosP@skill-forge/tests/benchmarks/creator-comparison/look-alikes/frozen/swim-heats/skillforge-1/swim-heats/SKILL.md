---
name: swim-heats
description: "Use this skill when the user wants to seed swimmers for one event at a swimming gala or club meet into heats and lanes from entry times (including swimmers with no time / NT), e.g. 'seed the 50m free', 'make a heat sheet', 'assign lanes from input.json', producing heats.csv. Not for scoring results, relay ordering or multi-event programmes."
---

# Swim heat and lane seeding

Seed one event: slowest heat first, fastest swimmers in the centre lanes, written to `heats.csv`.

## Inputs
`input.json` in the working folder:
`{"lanes": L, "swimmers": [{"name": str, "entry": int|null}, ...]}`
- `entry` is whole seconds; `null` = no time (written `NT`). Names are unique.
- If `input.json` is missing or `lanes` < 1, stop and tell the user. Do not guess.

## Steps
1. Let `N` = number of swimmers, `L` = lanes.
2. **Rank fastest to slowest.** Sort by entry ascending; every `null` entry ranks after all timed swimmers (slowest). Ties (including NT vs NT) break by `name` ascending, plain character-code comparison of the full name (e.g. "Finn Avery" < "Ivan Petrov" < "Nora Eads"). Rank 1 is fastest.
3. **Split into heats.**
   - `H = ceil(N / L)`.
   - `r = N mod L`; the first heat's size is `r` if `r > 0`, else `L`. All other heats have exactly `L` swimmers.
   - Heat 1 takes the slowest swimmers (the last ranks), heat `H` the fastest. Go through the ranking from the slowest end: heat 1 gets the slowest `size1`, heat 2 the next `L`, and so on. Heat `H` is always full-size and contains rank 1.
4. **Assign lanes inside each heat.** Re-rank that heat's swimmers fastest first (keep the step-2 order): seed 1, 2, ..., n.
   - Centre `c = ceil(L / 2)`.
   - Lane order list: `c, c+1, c-1, c+2, c-2, ...`, alternating up then down, dropping any lane outside `1..L`, until all lanes appear. L=6 → 3,4,2,5,1,6. L=5 → 3,4,2,5,1. L=4 → 2,3,1,4. L=1 → 1.
   - Seed `k` gets the `k`-th lane in that list. A short heat uses only the first `n` lanes of the list (so it is not centred on the pool; e.g. L=5, n=3 uses lanes 3,4,2 → shown as 2,3,4).
5. **Write `heats.csv`** beside `input.json`.

## Output format
- Header line exactly: `heat,lane,swimmer,entry`
- One row per swimmer, sorted by heat ascending then lane ascending.
- `entry` is the integer, or `NT` when null.
- Comma-separated, no spaces after commas, no extra blank lines. If a name contains a comma or quote, wrap it in double quotes (double any inner quote).
- If `N = 0`, write only the header.
- Re-read the file once after writing: row count must equal `N`, no lane repeats within a heat, and no lane exceeds `L`.

## Worked example
`lanes: 5`; Owen 29, Lara null, Hana 32, Zoe 30, Dev 32, Pia 34, Gina null, Cara 31 (N=8).
- Ranking: Owen 29, Zoe 30, Cara 31, Dev 32, Hana 32, Pia 34, Gina NT, Lara NT.
- H=2, r=3 → heat 1 = Pia, Gina, Lara; heat 2 = the other five.
- Heat 1 seeds: Pia→lane 3, Gina→4, Lara→2. Heat 2: Owen 3, Zoe 4, Cara 2, Dev 5, Hana 1.

```csv
heat,lane,swimmer,entry
1,2,Lara Diaz,NT
1,3,Pia Clark,34
1,4,Gina Moss,NT
2,1,Hana Ito,32
2,2,Cara Doyle,31
2,3,Owen Fisher,29
2,4,Zoe Banks,30
2,5,Dev Anand,32
```

## Ambiguity
- Entries that are not whole numbers or are negative/zero: treat as given numbers for sorting and print as-is; mention it to the user.
- A leftover heat of 1 or 2 swimmers is kept as the rule specifies (no rebalancing); mention it if it occurs.
