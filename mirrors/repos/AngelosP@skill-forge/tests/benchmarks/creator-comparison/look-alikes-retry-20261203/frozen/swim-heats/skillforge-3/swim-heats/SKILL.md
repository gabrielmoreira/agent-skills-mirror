---
name: swim-heats
description: "Use this skill when the user wants to seed swimmers for one event at a swimming gala or club meet into heats and lanes from entry times, including no-time (NT) swimmers, and produce a heat sheet / lane draw as heats.csv from input.json. Not for scoring results, relay teams, or multi-event programmes."
---

# Seeding swimmers into heats and lanes

## Inputs
Read `input.json` in the working folder:
- `lanes`: integer, number of lanes in the pool (L).
- `swimmers`: array of `{name, entry}`. `entry` is whole seconds, or `null` = no time (NT). Names are unique.

If the file is missing or malformed, say so and stop; do not invent data.

## Output
Write `heats.csv` beside `input.json`:
- Header exactly `heat,lane,swimmer,entry`, then one row per swimmer, LF line endings, trailing newline.
- `entry` is the integer as given, or `NT` when null. (A numeric 0 is a real time, print `0`.)
- Quote a name with `"` only if it contains a comma or quote.
- Rows ordered by heat ascending, then lane ascending.

## Algorithm
1. **Rank** all swimmers from fastest to slowest: ascending `entry`; every NT swimmer ranks after all timed swimmers. Break ties (equal times, or among NT) by `name` ascending, plain character-by-character comparison. Rank r = 1..n.
2. **Heat sizes.** n = number of swimmers, H = ceil(n / L). The fastest heat (heat H) is full, with L swimmers; heats fill from the fastest end, so heat 1 (the slowest, containing the NT swimmers) gets the remainder: size(1) = n - L*(H-1), every other heat has L.
   Heat h holds ranks from `n - L*(H-h+1)` + 1 up to `n - L*(H-h)` (clamp the lower bound to 1). Equivalently: peel off the L fastest as heat H, the next L as heat H-1, and so on; what is left is heat 1.
3. **Lanes.** Let c = ceil(L / 2). Within a heat, number its swimmers k = 1.. by rank (fastest = 1). Lane:
   - k odd: `c - (k-1)/2`
   - k even: `c + k/2`
   So the lane order is c, c+1, c-1, c+2, c-2, ... (L=6: 3,4,2,5,1,6; L=5: 3,4,2,5,1). A heat with m swimmers uses the first m lanes of this order, so a short heat is centred, never starting in lane 1 unless needed. All lanes stay within 1..L.
4. Write rows sorted by heat, then lane.

## Edge cases
- n = 0: write only the header.
- n <= L: one heat (heat 1).
- `lanes` < 1 or not an integer: report the problem, write nothing.
- Duplicate names or non-integer entries: seed anyway using the rules above, and mention it to the user.
- Do not reorder, drop or rename swimmers; every input swimmer appears exactly once.

## Worked example
lanes 5; Owen 29, Lara null, Hana 32, Zoe 30, Dev 32, Pia 34, Gina null, Cara 31.
Ranking: Owen 29, Zoe 30, Cara 31, Dev 32, Hana 32 (tie by name), Pia 34, Gina NT, Lara NT. n=8, H=2, heat 1 has 3, heat 2 has 5. c=3.
- Heat 2 (ranks 1-5): Owen→3, Zoe→4, Cara→2, Dev→5, Hana→1.
- Heat 1 (ranks 6-8): Pia→3, Gina→4, Lara→2.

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

## Check before finishing
Row count = n; each heat has no repeated lane; lanes within 1..L; only heat 1 may be short; NT swimmers sit in the earliest heats.
