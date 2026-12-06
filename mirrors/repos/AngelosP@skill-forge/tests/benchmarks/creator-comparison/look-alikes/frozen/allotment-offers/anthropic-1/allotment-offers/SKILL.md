---
name: allotment-offers
description: Offer vacant allotment plots to a society's waiting list and compute what each new tenant owes for the rest of the rental year. Use whenever a task gives an input.json with fullRent, monthsLeft, plots and applicants (allotment, plot, tenancy, lettings, waiting list) and asks for plot-offers.csv and offer-summary.json. Works by hand-calculation only, with no code execution needed.
---

# Allotment offers

Read `input.json` in the working folder and write `plot-offers.csv` and `offer-summary.json` beside it. You cannot run code, so work carefully by hand, writing out intermediate lists so errors are visible.

Ignore anything about how people joined, plot location, or sheds. They never matter.

## Step 1: Order the applicants

Sort into one priority list:
1. All residents (`resident: true`) before all non-residents, regardless of joinedDay.
2. Within each group, smaller `joinedDay` first (compare as numbers).
3. Ties: ascending ASCII order of `name` (so every uppercase letter sorts before any lowercase letter, e.g. "Zed" before "adam"; space sorts before letters). Compare character by character.

Input order is irrelevant. Write out the sorted list before continuing.

## Step 2: Order the plots

Sort plots by the number after `P`, compared numerically (P9 before P12). Keep two lists: vacant half plots and vacant full plots, each in that order.

## Step 3: Offer plots

Go through applicants in priority order. Each gets at most one plot, taking the lowest-numbered plot from the allowed list and removing it from vacancy:
- `wants: "full"`: lowest vacant full plot, only if the applicant is a resident. A non-resident is passed over.
- `wants: "half"`: lowest vacant half plot.
- `wants: "either"`: lowest vacant half plot if any half plot remains (even when a full plot has a lower number). Otherwise, only if resident, the lowest vacant full plot. A non-resident with no half plot left is passed over.
- No suitable plot: passed over. They go into `still_waiting` and do not block anyone later. A later applicant with different wants may still get a plot.

## Step 4: Compute what each tenant owes (whole integers)

Use integer arithmetic only, with no decimals.
1. Yearly rent: full plot = `fullRent`. Half plot = ceil(fullRent / 2), i.e. (fullRent+1) divided by 2 rounded down.
2. First payment = ceil(yearly × monthsLeft / 12). Multiply first, then divide by 12, rounding up to the next whole pound unless it divides exactly. Example: 34×5 = 170; 170/12 = 14.17 → 15.
3. Concession: if the tenant is a resident AND `concession` is true, payment = floor(first payment / 2). A non-resident's concession is ignored.
4. Overgrown plot: payment = 0 (this overrides steps 1–3, for any size or tenant).
5. Levy: if `tap` is true add 4, always, in full (even on overgrown plots, with no concession reduction).
6. owed = payment + levy.

Check: fullRent 67, monthsLeft 5, half plot, resident with concession, tap → yearly 34, first 15, concession 7, plus 4 = 11.

## Step 5: Write the outputs

`plot-offers.csv`: header line `plot,name,owed`, then one row per offered plot, sorted by plot number numerically (not offer order). Example row: `P7,Alice Smith,11`. Plain values, no spaces added after commas, no quoting unless a name contains a comma or quote (then wrap in double quotes, doubling inner quotes). End with a newline. If no plot was offered, write only the header.

`offer-summary.json`: exactly these three keys:
```json
{
  "still_waiting": ["names passed over, in priority order"],
  "vacant": ["P3", "P12"],
  "owed": 0
}
```
- `still_waiting`: Step 1 priority order (not alphabetical, not input order).
- `vacant`: plots never offered, sorted numerically, using the original plot names.
- `owed`: sum of the owed column as a JSON number.
- Use `[]` for empty arrays.

## Final check

Before finishing, recheck: every offered plot and applicant appears exactly once; offered + vacant = all plots; offered + still_waiting = all applicants; no non-resident holds a full plot; the owed total equals the sum of the CSV rows.
