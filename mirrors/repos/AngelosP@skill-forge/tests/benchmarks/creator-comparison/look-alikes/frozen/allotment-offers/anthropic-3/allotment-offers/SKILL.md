---
name: allotment-offers
description: Offer vacant allotment plots to a society waiting list and compute what each new tenant owes (prorated rent, concession, overgrown rent-free, water levy). Use whenever a task gives an input.json with fullRent, monthsLeft, plots and applicants and asks for plot-offers.csv and offer-summary.json, or mentions allotment lettings, waiting lists, or plot offers.
---

# Allotment offers

You cannot run code, so do everything by hand, carefully, writing intermediate tables in your reasoning. Use integer arithmetic only (no decimals) to avoid rounding mistakes.

## Steps

1. Read `input.json` (in the working folder). Fields: `fullRent`, `monthsLeft`, `plots` [{plot, size, tap, overgrown}], `applicants` [{name, joinedDay, resident, wants, concession}]. Ignore anything else (how they joined, gate position, sheds).

2. **Sort applicants** into priority order, ignoring file order:
   - all residents (`resident` true) first, then all non-residents;
   - within each group, smaller `joinedDay` first (compare as numbers);
   - ties: ascending ASCII order of name (byte order: uppercase before lowercase, space before letters).
   Write the sorted list out explicitly before proceeding.

3. **Sort the plots** by the integer after "P" (P9 before P12). Keep a list of vacant half plots and vacant full plots, each in that order.

4. **Work through applicants in sorted order**; each gets at most one plot:
   - `wants` "full": lowest vacant full plot, residents only. Non-resident: passed over.
   - `wants` "half": lowest vacant half plot.
   - `wants` "either": lowest vacant half plot if any half is vacant (even if a full has a lower number); otherwise lowest vacant full plot, residents only. A non-resident who wants either gets only a half plot, else is passed over.
   - If no suitable plot: passed over (add to still_waiting; they stay in list order). Remove an assigned plot from the vacant lists immediately.
   A passed-over applicant does not block anyone; later applicants still get their turn.

5. **Compute owed** for each offer, with M = monthsLeft:
   - yearly = fullRent for a full plot; for a half plot `ceil(fullRent/2)` = (fullRent+1) div 2.
   - first = `ceil(yearly × M / 12)` = (yearly×M + 11) div 12 (integer division, floor).
   - If the tenant is a resident AND concession is true: first = floor(first / 2). A non-resident's concession is ignored.
   - If the plot is overgrown: first = 0 (overrides everything above).
   - levy = 4 if the plot's tap is true, else 0 (never reduced or halved, applies to overgrown plots too).
   - owed = first + levy.
   Check with the example: fullRent 67, M 5, half plot: yearly 34, first = (170+11) div 12 = 15; resident with concession: 7; with tap: 11.

6. **Write `plot-offers.csv`** beside input.json: header line `plot,name,owed`, then one row per offered plot, sorted by plot number numerically (not offer order). Plot written as in input (e.g. P7). Use `\n` line endings. If a name contains a comma or quote, wrap it in double quotes (doubling inner quotes). With no offers, the file has only the header.

7. **Write `offer-summary.json`** beside input.json with exactly these keys:
   ```json
   {"still_waiting": ["name", ...], "vacant": ["P3", ...], "owed": 123}
   ```
   - `still_waiting`: passed-over applicants' names in priority order (the sorted order from step 2, not file order).
   - `vacant`: plots never offered, sorted numerically.
   - `owed`: integer sum of all owed values (0 if none).
   Use `[]` for empty lists.

8. Re-verify before finishing: every applicant is either in the CSV or in still_waiting (counts add up); every plot is either in the CSV or in vacant; no non-resident has a full plot; the owed total equals the sum of CSV rows; CSV rows are in numeric plot order.
