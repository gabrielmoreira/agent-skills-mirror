---
name: warranty-claims
description: Decides a batch of product warranty claims (input.json with categories, products and claims), writing claims-report.csv with each claim's decision, reason and payout and claim-summary.json with counts, total paid and rejections by reason. Use when asked to approve, reject or pay out warranty or repair claims against coverage periods, registration, accident limits, deductibles and per-unit payout limits.
---

# Warranty claims

Decide every claim in `input.json`. Write exactly two files beside it: `claims-report.csv` and `claim-summary.json`. Do not change `input.json` and do not leave any other files behind.

## Input

- `categories`: object, category name → standard coverage in whole days.
- `products`: `{sku, name, category, priceCents}`. The name never matters.
- `claims`: `{claim, sku, serial, purchaseDay, registeredDay, refurbished, filedDay, issue, repairCents}`. `registeredDay` may be null; `issue` is `defect`, `accident` or `wear`.

Work in whole days and whole cents. **age** = filedDay − purchaseDay. **registered in time** = registeredDay is not null and registeredDay − purchaseDay ≤ 30 (exactly 30 counts).

## Step 1: per-claim checks (each claim on its own)

1. **Coverage days**
   - Not refurbished: the category's standard days, plus 180 if registered in time.
   - Refurbished: half the standard days, dropping any half day (365 → 182, 545 → 272). Refurbished units **never** get the 180 extra days, even if registered in time.
2. **Accident limit**: 120 days if registered in time (refurbished units too), otherwise 90.
3. **Amount** = the lower of repairCents and the product's price.
4. **Deductible**: only when age > 365 (age exactly 365 → none). It is 15% of the **price** (not of the quote), in cents: price × 15 ÷ 100, and a remainder of exactly half a cent or more rounds **up** (e.g. 15% of 4,030 cents = 604.5 → 605). Subtract it from the amount from rule 3.
5. Reject with the **first** reason in this list that applies:
   1. `wear`: the issue is wear.
   2. `expired`: age > coverage days (age equal to coverage is in time).
   3. `accident-window`: the issue is accident and age > accident limit (age equal to the limit is fine).
   4. `below-deductible`: the deductible is equal to or larger than the amount (the amount after the deductible would be 0 or less).

## Step 2: per-serial payout limit

For each serial, the total paid can never exceed the product's price. Take that serial's claims **not rejected in step 1**, ordered by filedDay, then by claim ID in plain ASCII order (capital letters before lower case; compare character by character; do not use the order they appear in the file). Start with "left" = price:

- amount (after deductible) ≤ left → `approved`, pays the amount; subtract it from left.
- amount > left and left > 0 → `partial`, pays exactly what is left; left becomes 0.
- left = 0 → `rejected`, reason `limit-reached`, pays 0.

Rejected claims use up nothing.

## Outputs

### claims-report.csv

- Header: `claim,decision,reason,payout`. One row per claim.
- `reason` is empty for approved and partial claims.
- `payout` is in dollars with exactly two decimals (`0.00` when rejected).
- Sort by payout, largest first. Equal payouts go in ascending ASCII order of claim ID.

### claim-summary.json

An object with exactly these keys:

- `approved`, `partial`, `rejected`: the number of claims with each decision.
- `paid`: total paid as a JSON number of dollars (41250 cents → `412.5`).
- `rejected_by_reason`: `{ "wear", "expired", "accident-window", "below-deductible", "limit-reached" }` in that order, each a count, with zeros included.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Make a table with one line per claim: age, registered in time?, coverage, accident limit, amount, deductible, step-1 result.
2. Group the surviving claims by serial and walk each group in filing order (claim ID breaks same-day ties), tracking what is left of the price.
3. Re-check the edge cases before writing:
   - age exactly equal to the coverage or the accident limit;
   - age exactly 365;
   - registration exactly 30 days after purchase;
   - refurbished units with odd standard days;
   - deductibles ending in half a cent;
   - a serial whose claim IDs are not in filing order.
4. Write both files and re-read them against the rules.
