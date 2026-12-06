---
name: regatta-series
description: "Use this skill when the user wants a dinghy or sailing regatta series scored from race officer sheets: low-point scoring with DNF, OCS, DNS, DSQ and SCP codes, a discard, tie-breaks, a ranked series table (series.csv) and per-race winners. Not for handicap/rating-corrected racing or non-sailing league tables."
---

# Regatta series scoring (low point)

Work by hand from the files; no code execution is needed. Do the arithmetic carefully and re-check it.

## Inputs
`input.json` in the working folder:
- `boats`: `[{sail, name}]`, every boat entered (N = number of entries).
- `races`: `[{race, finishers, codes}]` in sailing order. `finishers` = sail numbers in crossing order. `codes` = `[{sail, code}]`, code in DNF, OCS, DNS, DSQ, SCP.

Race number k (1-based) = position in the `races` array. Use the array order, not the `race` value, for columns.
No handicap, wind, course or time matters. Do not invent other rules.

## Step 1: Score each race (per race, per boat)
Let S = starters = (count of finishers, DSQ boats included) + (count of codes DNF or OCS).
Let N = boats entered.

Build the place list: take `finishers` in order, remove DSQ boats, number the rest 1, 2, 3... (place). SCP boats stay in the list and keep their place.

For every boat in `boats`:
| Situation | Score |
|---|---|
| In finishers, no code | place |
| SCP | min(place + 3, S + 1); other boats' places are unchanged |
| DSQ | N + 1 |
| DNF or OCS | S + 1 |
| DNS | N + 1 |
| In neither finishers nor codes | N + 1 |

Scores are whole numbers >= 1. Mark each DSQ race score as "not discardable".

## Step 2: Race winners
Winner of race k = the boat whose score is exactly 1. This is the first non-DSQ finisher unless that boat is SCP (it then scores 4 or less-capped, not 1). If no boat scored 1, write `null` for sail and mention it in your reply. Ties for 1 cannot occur.

## Step 3: Discard
Let R = number of races. If R >= 4, each boat discards exactly one score; if R < 4, no discard and no brackets (net = total).
- Candidates = the boat's race scores except DSQ races.
- Discard the highest candidate score. If the highest value appears in several races, discard the one in the latest race.
- If a boat has no candidates (DSQ in every race), it has no discard.
- total = sum of all R scores (DSQ scores included); net = total - discarded score (0 if none).

## Step 4: Rank
Sort by these keys in order; lower/better first:
1. net ascending.
2. Tie-break A: each boat's scores sorted best to worst, **leaving out the discarded score** (remove just the one discarded race); compare element by element; the lower score at the first difference ranks ahead.
3. Tie-break B: compare scores in the final race, then race R-1, ... down to race 1, **including** discarded scores; the lower at the first difference ranks ahead.
4. Sail number ascending.

Ranks are 1, 2, 3... with no sharing. Boats with no discard (R < 4) use all scores in A.

## Step 5: Write outputs beside `input.json`
`series.csv`:
- Header: `rank,sail,boat,r1,r2,...,rR,total,net`
- One row per boat in rank order, all boats in `boats` included.
- Race cells: plain integer; the discarded score is `(n)`, e.g. `(8)`. Exactly one bracketed cell per boat when R >= 4, none otherwise.
- Quote the boat name with double quotes (doubling inner quotes) if it contains a comma, quote or newline. Otherwise write it as is.
- Lines end with a newline; no spaces around commas.

`race-winners.json`: JSON array, one `{"race": <race value from input>, "sail": <sail number>}` per race in race order, sail as a number.

## If something is off
- A sail in `finishers` or `codes` that is not in `boats`: ignore it for scoring, but still count a finisher in S; mention it in your reply.
- A boat both in finishers and coded DNF/OCS/DNS: treat the code as stated only for SCP and DSQ; otherwise follow the finishers list and mention it.
- A boat with two codes in one race: DSQ wins; mention it.
- Empty `finishers`: S counts only DNF/OCS boats; nobody scores 1, winner is `null`.

## Worked example
N = 8. Race: finishers [11, 12, 13, 14, 15]; codes: 12 DSQ, 15 SCP, 20 DNF (20 is not in finishers).
S = 5 + 1 = 6. Places after removing 12: 11→1, 13→2, 14→3, 15→4.
Scores: 11=1, 13=2, 14=3, 15=min(4+3, 7)=7, 12=9 (N+1), 20=7 (S+1), absent boats=9.
Winner: sail 11.

Discard example: scores 3, 9(DSQ), 5, 5 over four races -> candidates 3, 5, 5; discard the later 5 -> `3,9,5,(5)`, total 22, net 17.

Before finishing, re-verify that every row has R race cells, totals add up, and the rank order obeys Step 4.
