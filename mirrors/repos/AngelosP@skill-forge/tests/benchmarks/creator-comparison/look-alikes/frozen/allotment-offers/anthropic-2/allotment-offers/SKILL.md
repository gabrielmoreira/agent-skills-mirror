---
name: allotment-offers
description: Offer vacant allotment plots to a society's waiting list and compute what each new tenant owes (prorated rent, concession, overgrown rent-free, water levy). Use whenever a task mentions input.json with plots and applicants, allotment lettings, waiting lists, plot-offers.csv or offer-summary.json, even if the skill isn't named.
---

# Allotment offers

You cannot run code, so do everything by careful hand calculation, writing your working out as you go. Use integer arithmetic only, to avoid rounding slips.

## Input
Read `input.json` in the working folder:
- `fullRent` (whole pounds/year), `monthsLeft` (1-11)
- `plots`: `{plot, size ("full"|"half"), tap, overgrown}`; plot name is "P" + number
- `applicants`: `{name, joinedDay, resident, wants ("full"|"half"|"either"), concession}`

Ignore anything else (how they joined, gate position, sheds). Input order is irrelevant.

## Step 1: Order the applicants
Sort into a priority list:
1. All residents (`resident: true`) before all non-residents, regardless of joinedDay.
2. Within each group, smaller `joinedDay` first (numeric comparison).
3. Ties on joinedDay: ascending ASCII order of name (so uppercase letters sort before lowercase, e.g. "Zed" < "adam"; compare character by character; a shorter prefix comes first).

Write out the sorted list before continuing.

## Step 2: Sort the plots
Order plots by the number after "P", compared numerically (P9 before P12). Keep two lists of vacant plots: vacant halves and vacant fulls, each in numeric order.

## Step 3: Make offers
Go through the sorted applicants one at a time. Each gets at most one plot, taking the lowest-numbered one from the relevant list and removing it from the vacant lists:
- `wants: "full"`: lowest vacant full plot, only if resident. A non-resident is passed over.
- `wants: "half"`: lowest vacant half plot.
- `wants: "either"`: lowest vacant half plot if any half remains (even when a full plot has a lower number). Otherwise, if resident, lowest vacant full plot. A non-resident with no half left is passed over.
- If no suitable plot exists, the applicant is passed over (added to still_waiting, in priority order). Passing over someone does not stop later applicants from being served; later applicants may still get plots that suit them.

Plots never offered stay vacant.

## Step 4: Amount owed for each offered plot
Let R = yearly rent: full plot -> `fullRent`; half plot -> ceil(fullRent / 2), i.e. (fullRent + 1) div 2 using integer division.

1. First payment F = ceil(R x monthsLeft / 12) = (R x monthsLeft + 11) div 12 (integer division, rounding down the quotient).
2. If the tenant is a resident AND `concession` is true: F = floor(F / 2). A non-resident's concession is ignored.
3. If the plot is `overgrown`: F = 0 (overrides everything above, including for concession holders).
4. Levy = 4 if the plot's `tap` is true, else 0. It is never prorated or halved and applies to overgrown plots too.
5. owed = F + levy.

Check against the example: fullRent 67, monthsLeft 5 -> half R = 34; F = (170 + 11) div 12 = 15; concession resident -> 7; with tap -> 11.

Apply the steps in this order: round up, then concession, then overgrown zeroing, then add levy. Work out each tenant's figures explicitly (R, F, after concession, levy, owed).

## Step 5: Write outputs (beside input.json)

**plot-offers.csv**: header line exactly `plot,name,owed`, then one row per offered plot, sorted by plot number numerically (not offer order), e.g. `P7,Maria,11`. No quotes unless a name contains a comma (then quote it). If no offers, write the header only. Owed values are plain integers.

**offer-summary.json**: an object with exactly these keys:
```json
{
  "still_waiting": ["names passed over, in priority order"],
  "vacant": ["P3", "P12"],
  "owed": 42
}
```
- `still_waiting`: passed-over applicants, in the Step 1 priority order (not alphabetical).
- `vacant`: unoffered plot names sorted numerically.
- `owed`: integer sum of all owed values (0 if none).
- Use `[]` for empty lists.

## Final checks
- Every plot appears in exactly one place: a CSV row or `vacant`. Every applicant appears either in a CSV row or in `still_waiting`, never both, never twice.
- No non-resident holds a full plot.
- CSV owed values sum to the summary `owed`.
- Re-verify the arithmetic of each row once more.
