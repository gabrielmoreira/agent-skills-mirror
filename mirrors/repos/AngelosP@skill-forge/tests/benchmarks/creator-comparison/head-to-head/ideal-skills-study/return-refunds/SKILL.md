---
name: return-refunds
description: Processes a store returns-desk queue (input.json with defaultDays, categoryDays, restockPercent and returns) into refunds.csv with each accepted return's refund and refused.json with the refused refs. Use when asked to decide product returns, refunds or restocking fees against a return window.
---

# Return refunds

Decide every return in `input.json`. Write exactly two files beside it: `refunds.csv` and `refused.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Window:** a category listed in `categoryDays` uses that number of days. Every other category uses `defaultDays`. A listed window replaces the default even when it is shorter; never take the longer of the two.
2. **Accepted or refused:** days kept = `returnedDay − boughtDay`. The return is accepted when the days kept are **less than or equal to** the window, so the last day of the window is still accepted. Otherwise it is refused.
3. **Refund:**
   - Unopened (`opened: false`): the full `priceCents`.
   - Opened: the fee is `priceCents × restockPercent ÷ 100`, with any fraction of a cent **dropped**. 299.85 becomes 299; never round up. The refund is the price minus the fee.
4. **refunds.csv:**
   - header `ref,refund`, then one row per **accepted** return only. Refused returns are not listed, not even with 0.00;
   - `refund` in dollars with two decimals and no sign (1700 cents → `17.00`);
   - rows ordered by `returnedDay`, earliest first. Returns on the same day keep their input order. Do not sort by ref.
5. **refused.json:** a JSON array of the refused refs, in input order (unsorted), or `[]` when there are none.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each return, write down its window, days kept, and whether it is accepted.
2. For each accepted opened item, multiply the price by the percent, then drop the last two digits to get the fee in whole cents. For example, 1999 × 15 = 29985, so the fee is 299.
3. List the accepted returns by `returnedDay`, keeping input order within a day, and write both files.
