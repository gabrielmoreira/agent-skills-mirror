---
name: allotment-offers
description: "Use this skill when the user wants to offer vacant allotment plots to a society's waiting list applicants and work out what each new tenant owes for the rest of the rental year (prorated rent, concessions, overgrown plots, water levy), producing plot-offers.csv and offer-summary.json from input.json. Not for general lettings advice or other rent calculations."
---

# Allotment offers

Work by hand (no commands needed): read `input.json` in the working folder, decide offers, write two files beside it.

## Input
`input.json`: `fullRent` (whole pounds), `monthsLeft` (1-11), `plots` [{plot, size "full"|"half", tap, overgrown}], `applicants` [{name, joinedDay, resident, wants "full"|"half"|"either", concession}]. Names are unique. Ignore how people joined, gate position, sheds, and input order. If a field is missing or malformed, make the most reasonable reading, and mention it in the reply.

## Steps
1. **Order applicants.** Residents first (resident=true), then non-residents. Within each group: ascending `joinedDay` (numeric), ties by ascending ASCII (case-sensitive, so uppercase before lowercase) name. Write the sorted list out before continuing.
2. **Order plots** by the integer after "P" (P9 before P12). Keep the vacant pool in that order.
3. **Offer, one applicant at a time in priority order**, at most one plot each:
   - wants "full": the lowest-numbered vacant full plot, only if resident; otherwise passed over.
   - wants "half": the lowest-numbered vacant half plot.
   - wants "either": the lowest-numbered vacant half plot if any half is vacant (even if a full plot has a lower number); else, only if resident, the lowest-numbered vacant full plot; else passed over.
   - Non-residents are never offered a full plot.
   - Passed-over applicants are added to `still_waiting` (in priority order). Remove offered plots from the pool.
4. **Compute owed** for each offered plot (integers only; use exact integer arithmetic, no decimals):
   - `yearly` = fullRent if full; `ceil(fullRent / 2)` if half (= (fullRent+1) div 2).
   - `first` = `ceil(yearly * monthsLeft / 12)` = (yearly*monthsLeft + 11) div 12.
   - If the applicant is a resident AND concession: `first = floor(first / 2)`. A non-resident's concession is ignored.
   - If the plot is overgrown: `first = 0` (applied after/overriding the above).
   - `levy` = 4 if tap is true, else 0 (never prorated, halved or waived).
   - `owed = first + levy`.
5. **Write `plot-offers.csv`**: header `plot,name,owed`, then one row per offered plot sorted by plot number numerically, e.g. `P7,Ann Lee,11`. No rows other than the header if no offers. Quote a name only if it contains a comma or quote (CSV-escape with doubled quotes). Newline-terminated lines.
6. **Write `offer-summary.json`**: exactly keys `still_waiting` (names, priority order), `vacant` (plots never offered, numeric plot order), `owed` (sum of all owed, integer). Use `[]` when empty.
7. Re-check: each applicant appears at most once; every plot is in exactly one of the CSV or `vacant`; the sum matches.

## Worked example
fullRent 67, monthsLeft 5. Half plot: yearly 34 (33.50 rounded up); first = (34*5+11) div 12 = 181 div 12 = 15. Resident with concession: floor(15/2) = 7. Tap: 7+4 = 11. Same plot overgrown: 0+4 = 4. Non-resident with concession: 15 (+4 if tap).

Offer example: plots P12 full, P9 half, P3 full; applicants A (resident, "either"), B (non-resident, "full"). A gets P9 (half preferred). B is passed over (non-resident, full only). P3 and P12 are vacant.
