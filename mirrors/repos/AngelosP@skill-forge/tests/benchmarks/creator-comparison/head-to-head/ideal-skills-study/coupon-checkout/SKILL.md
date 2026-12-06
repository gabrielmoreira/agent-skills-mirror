---
name: coupon-checkout
description: Re-runs a grocery store's coupon decisions for a day of baskets (input.json with day, products, coupons, members and baskets) into receipts.csv with each basket's subtotal, discount and total and rejected-coupons.json with every rejected code and its reason. Use when asked to apply bogo, percent-off and amount-off coupons plus member discounts to shopping baskets.
---

# Coupon checkout

Work through the baskets in `input.json` **in the order listed**: amount coupons used by one basket affect later ones. Write exactly two files beside it: `receipts.csv` and `rejected-coupons.json`. Do not change `input.json` and do not leave any other files behind.

## Per basket, in this order

1. **Line amounts:** each line's amount is price × qty. The subtotal is the sum of the line amounts.
2. **Check each handed-over code:**
   - If the code is not in `coupons`, it is rejected as `unknown`.
   - If `day` is after `expiresDay`, it is rejected as `expired`. A coupon is still valid **on** its `expiresDay`.
   - Rejected codes do nothing else.
3. **Bogo (valid):** on the named sku's line, every second unit is free, so the free units are qty ÷ 2 rounded down. For example, 5 units get 2 free and 1 unit gets none. Reduce that line's amount by the free units × price. This happens before every other discount.
4. **Percent (valid):**
   - Work each valid percent coupon out line by line. For every line in its `dept`, take the reduced line amount × percent ÷ 100 and **drop** any fraction of a cent. Add those line discounts together.
   - Never take the percent once on the department total.
   - Use only the coupon with the **largest** discount. If two discounts are equal, use the one whose code comes first in plain ASCII order, whatever order they were handed over in.
   - Every other valid percent coupon is rejected as `not-best`.
   - Take the chosen discount off.
5. **Amount (valid):**
   - The basket qualifies if its amount after the bogo and percent discounts is **at least** `minSpendCents`. Exactly the minimum is enough. Never check the undiscounted subtotal.
   - Each amount code can be redeemed only **once in the whole day**. If an earlier basket already redeemed it, reject it as `used`.
   - If the basket falls short, reject the code as `below-minimum`. That does **not** use the code up, so a later basket may still redeem it.
   - Otherwise take `amountCents` off and mark the code as redeemed.
6. **Member 5%:**
   - Applies only when `member` is not null. Look the member's level up in `members`.
   - Take 5% of the amount after all coupons and **drop** any fraction of a cent.
   - A **basic** member gets it only if the basket did **not** redeem an amount coupon. A **gold** member always gets it.
7. **total** = the amount after the member discount. **discount** = subtotal − total.

Percent and bogo coupons can be used by any number of baskets.

## Files

- **receipts.csv:**
  - header `basket,subtotal,discount,total`;
  - one row per basket, in the order they were rung up;
  - amounts in dollars with two decimals and no sign (2616 → `26.16`).
- **rejected-coupons.json:**
  - an array of `{"basket", "code", "reason"}` objects;
  - listed basket by basket in ring-up order, and within a basket in the order the codes were handed over, not sorted by code;
  - `[]` if nothing was rejected.

## Example

A basic member hands over 10% off dairy and 500 off a 3000 minimum.
- The basket is 2 cheeses at 1595 (3190) plus bread at 245, so the subtotal is 3435.
- The percent coupon takes 319 off the cheese line, leaving 3116.
- 3116 ≥ 3000, so 500 more comes off, leaving 2616.
- An amount coupon was used, so the basic member gets no 5%.
- Total `26.16`, discount `8.19`.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

Keep a running list of redeemed amount codes. For each basket, write down the line amounts, then each step above with the amount after it, before writing its row.
