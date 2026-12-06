---
name: allotment-offers
description: "Use this skill when a user wants to offer vacant allotment plots to a society's waiting list applicants and work out what each new tenant owes for the rest of the rental year (prorated rent, concession, overgrown plots, water levy). Covers lettings from input.json with plots and applicants, producing plot-offers.csv and offer-summary.json. Not for general budgeting or unrelated waiting lists."
---

# Allotment offers

Work by hand (no commands needed): read `input.json` in the working folder, write `plot-offers.csv` and `offer-summary.json` beside it.

## Input
`input.json`: `fullRent` (whole pounds/year), `monthsLeft` (1-11), `plots` [{plot "P<n>", size "full"|"half", tap bool, overgrown bool}], `applicants` [{name, joinedDay, resident bool, wants "full"|"half"|"either", concession bool}]. Ignore everything else (how they joined, gate position, sheds). If the file is missing or a field is absent, say so and stop; don't guess. Empty plots or applicants are valid.

## Step 1: Priority order
Sort applicants by: residents first (resident true), then `joinedDay` ascending, then name in ascending ASCII order (uppercase before lowercase, byte-wise). Input position is irrelevant. Non-residents always come after all residents regardless of joinedDay.

## Step 2: Offers
Sort vacant plots by the integer after "P" (P9 before P12). Go through applicants in priority order; each gets at most one plot, removed from the vacant list once offered:
- wants "full": lowest-numbered vacant full plot, residents only.
- wants "half": lowest-numbered vacant half plot.
- wants "either": lowest-numbered vacant half plot if any half is vacant (even if a full has a lower number); otherwise lowest-numbered vacant full plot, residents only.
- Non-residents are never offered a full plot (a non-resident wanting "full" is passed over; "either" means half only).
- No suitable plot: passed over, stays waiting (add to still_waiting in priority order). Later applicants are still considered.

## Step 3: Amount owed (whole pounds, integer arithmetic)
Let F = fullRent, M = monthsLeft.
1. yearly = F for full; for half ceil(F / 2) = (F + 1) div 2.
2. first = ceil(yearly * M / 12) = (yearly*M + 11) div 12.
3. If resident AND concession: first = first div 2 (floor). A non-resident's concession is ignored.
4. If plot overgrown: first = 0 (applies after and regardless of concession/size).
5. levy = 4 if tap else 0 (never prorated, halved, or waived, including overgrown plots).
6. owed = first + levy.

## Step 4: Outputs
`plot-offers.csv`: header `plot,name,owed`, then one row per offered plot sorted by plot number numerically, e.g. `P7,Ann,11`. No quoting unless a name contains a comma or quote (then quote per CSV, doubling quotes). Header only if no offers. Newline after each line.

`offer-summary.json`: exactly keys
```
{"still_waiting": [names in priority order], "vacant": [plots unoffered, numeric order], "owed": total of all owed}
```
Use `[]` when empty, and `owed` 0 if no offers.

## Example
fullRent 67, monthsLeft 5, half plot P3 with tap, not overgrown, resident with concession: yearly 34; first = (170+11) div 12 = 15; concession 15 div 2 = 7; levy 4; owed 11. Same plot overgrown: 0 + 4 = 4.

## Check before finishing
Recount: each plot used once, each applicant at most once, still_waiting + offered = all applicants, vacant + offered = all plots, total equals the CSV sum.
