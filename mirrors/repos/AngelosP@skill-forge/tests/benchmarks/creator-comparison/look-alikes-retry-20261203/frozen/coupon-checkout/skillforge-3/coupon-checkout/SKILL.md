---
name: coupon-checkout
description: "Use this skill when you need to re-run or audit a day's grocery basket coupon decisions from input.json: apply bogo, percent and amount coupons plus the member discount per the store coupon handbook, and produce receipts.csv and rejected-coupons.json. Not for staff discounts, loyalty points or generic price calculations."
---

# Coupon checkout re-run

Recompute every basket of one day, in the order rung up, and write two files beside `input.json`. Work by hand and carefully: all arithmetic is integer cents.

## Inputs

Read `input.json`: `day`, `products` [{sku, dept, priceCents}], `coupons` (bogo `{code,type,sku,expiresDay}`, percent `{code,type,dept,percent,expiresDay}`, amount `{code,type,amountCents,minSpendCents,expiresDay}`), `members` (id -> "gold"|"basic"), `baskets` [{basket, member, lines:[{sku,qty}], codes}].
If the file is missing or malformed, stop and tell the user; do not guess data.

## State across baskets

Keep a set `redeemed` of amount-coupon codes used so far today (starts empty). Process baskets strictly in input order, because it changes outcomes.

## Per basket, in this order

1. **Line amounts.** For each line, `price` = priceCents of its sku, `amount = price * qty`. `subtotal` = sum of the amounts.
2. **Classify each code** (keep the handed-over order for output):
   - Not in `coupons` -> reject `unknown`.
   - `day > expiresDay` -> reject `expired` (equal to expiresDay is still valid).
   - Otherwise valid; handle by type below. Unknown/expired codes do nothing else (never redeemed, never compete as best).
3. **Bogo** (valid one, at most one). On every line with the coupon's sku: `free = floor(qty/2)`; `amount = price * (qty - free)`. qty 1 -> 0 free, qty 4 -> 2, qty 5 -> 2. Do this before anything else.
4. **Percent** (only one may be used). For each valid percent coupon compute
   `disc = sum over lines whose dept == coupon.dept of floor(lineAmount * percent / 100)`,
   using the line amounts after bogo (a line's dept comes from products). Pick the largest `disc`; on a tie the code that is smaller in plain ASCII order (uppercase before lowercase, digits before letters, compare character by character). Every other valid percent code is rejected `not-best`. Subtract the winner's disc from the running amount. Use exact arithmetic for floor (if percent is fractional, multiply first, then divide and drop the fraction).
5. **Amount** (valid one, at most one). `running` = sum of line amounts after bogo, minus the percent discount. Check in this order:
   - code already in `redeemed` -> reject `used` (checked before the minimum).
   - `running < minSpendCents` -> reject `below-minimum`; do NOT add to `redeemed`.
   - else subtract `amountCents` from running, add the code to `redeemed`, mark `usedAmount = true`.
   The undiscounted subtotal never counts toward the minimum; `running >= minSpendCents` (equal is enough) qualifies.
6. **Member discount.** Applies when `member` is not null and `members[member]` exists, and either `usedAmount` is false or the member is "gold".
   `memberDisc = floor(running * 5 / 100)`; subtract it. Basic member + used amount coupon -> none. A null member, or an id missing from `members`, gets none.
7. `total = running` after all of the above; `discount = subtotal - total`.

Rejected `used` only comes from the amount rule; bogo and percent coupons can be used by any number of baskets.

## Outputs (write both, beside input.json)

**`receipts.csv`**: header line `basket,subtotal,discount,total`, then one row per basket in input order. Money = cents / 100 with exactly two decimals, no sign, no thousands separators (e.g. 2616 -> `26.16`, 5 -> `0.05`, 0 -> `0.00`). Write the basket value as given. No quotes, no blank lines, no extra columns.

**`rejected-coupons.json`**: JSON array of `{"basket":..., "code":"...", "reason":"..."}`, one per rejected code, ordered basket by basket (input order), and within a basket in the order the codes were handed over (not sorted by code or by reason). reason is one of `unknown`, `expired`, `not-best`, `below-minimum`, `used`. Keep the basket value's original JSON type. Write `[]` if none.

## Edge cases

- A basket with no codes, no lines of a coupon's dept, or an empty rejected list is fine; just compute normally.
- Floor happens only where stated (per percent line, member discount); never round elsewhere. Values are non-negative, so floor = drop the fraction.
- A percent coupon discounting 0 is still valid; it can win or tie like any other.
- If a data fact is violated (e.g. unknown sku in a line), do not invent a price; mention it in your reply and treat the missing value conservatively as 0 cents.
- Before writing, re-check each basket: `subtotal - bogo - percent - amount - member = total`, and that no amount code appears in `redeemed` twice.

## Worked example

Basic member, codes [P10 (percent, dairy, 10), A500 (amount 500, min 3000)]. Lines: 2 cheese (dairy) at 1595, 1 bread at 245. Subtotal 3435. Percent: floor(3190*10/100)=319 -> 3116. 3116 >= 3000 so amount applies -> 2616; A500 redeemed. Basic member with amount coupon: no 5%. Total 2616, discount 819 -> row `B1,34.35,8.19,26.16`. No rejections.
