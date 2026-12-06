---
name: allotment-offers
description: Offers vacant allotment plots to a society's waiting list and works out each new tenant's part-year rent and tap levy (input.json with fullRent, monthsLeft, plots and applicants), writing plot-offers.csv and offer-summary.json. Use when asked to work through an allotment waiting list and let out vacant plots.
---

# Allotment offers

Work through the waiting list in `input.json`. Write exactly two files beside it, `plot-offers.csv` and `offer-summary.json`. Do not change `input.json` and do not leave any other files behind.

## Priority order

1. Every **resident** comes before every non-resident, however long the non-resident has waited.
2. Within each group, earlier `joinedDay` first.
3. Same `joinedDay`: ascending ASCII order of name (not input order).

## Offers

Go through the applicants in priority order. Each gets **at most one** plot.

1. Plot numbers are compared **as numbers**: P9 comes before P12 (never compare the names as text).
2. `wants: "half"` → the lowest-numbered vacant **half** plot. `wants: "full"` → the lowest-numbered vacant **full** plot.
3. `wants: "either"` → the lowest-numbered vacant **half** plot if any half plot is vacant, even when a full plot has a lower number; a full plot only when no half plot is left.
4. **Non-residents are never offered a full plot.** A non-resident wanting full is passed over; a non-resident wanting either can only get a half plot.
5. No suitable plot → passed over (stays waiting). Plots nobody gets stay vacant.

## What each tenant owes (whole pounds)

1. **Yearly rent:** full plot = `fullRent`; half plot = half of `fullRent`, **rounded up** to a whole pound when odd (67 → 34).
2. **First payment** = yearly rent × `monthsLeft` ÷ 12, **rounded up** to the next whole pound unless already whole.
3. **Concession:** only when the applicant is a **resident** with `concession: true`. They pay half of the first payment, **rounded down** (15 → 7). Halve the first payment, not the yearly rent. A non-resident's concession card is ignored.
4. **Overgrown plot:** rent for this first payment is 0, whatever its size and whoever takes it.
5. **Tap levy:** a plot with `tap: true` adds a flat **4**. Never reduced for part of a year, never halved by a concession, charged on overgrown plots too.
6. **Owed** = rent payment + levy.

## Output

`plot-offers.csv`: header `plot,name,owed`, one row per offered plot, ordered by plot number compared as numbers (not the sequence offers were made).

`offer-summary.json`: an object with exactly the keys
- `still_waiting`: names of passed-over applicants, in priority order;
- `vacant`: plots nobody was offered, by plot number as numbers;
- `owed`: total owed by all new tenants.

Use `[]` for an empty list.

## Worked example

fullRent 67, monthsLeft 5, half plot with a tap, resident with concession: yearly 34; 34 × 5 = 170, 170 ÷ 12 = 14.17 → 15; concession 7.50 → 7; plus 4 → owes 11.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Write the priority list first: residents by day then name, then non-residents by day then name.
2. Write the vacant plots sorted by number, with size, tap and overgrown.
3. Walk the priority list, crossing off each plot as it is offered and noting who is passed over.
4. Work out each tenant's owed amount step by step, then write both files.
