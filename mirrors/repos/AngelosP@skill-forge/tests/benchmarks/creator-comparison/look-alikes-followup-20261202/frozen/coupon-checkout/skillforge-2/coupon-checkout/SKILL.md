---
name: coupon-checkout
description: "Use this skill when the user wants to re-run, replay or audit a day's grocery basket coupon decisions per the store coupon handbook (bogo, percent, amount coupons, member discount), producing receipts.csv and rejected-coupons.json from input.json."
---

# Coupon checkout replay

Use for recomputing one day of baskets with coupons and member discounts. Do not use for staff discounts, other stores' rules, or general pricing questions.

## Inputs
`input.json` in the working folder: `day`, `products` [{sku,dept,priceCents}], `coupons`, `members` (id -> "gold"|"basic"), `baskets` [{basket,member,lines:[{sku,qty}],codes}]. All money is integer cents. Read the whole file first. If a field is missing, treat it as empty; if a sku is not in products, note it in your reply and treat price as 0.

## Procedure
No tools to run code: compute by hand, carefully, writing intermediate figures for each basket (you may keep notes in your reasoning only; write no extra files).

Keep a set `redeemed` of amount codes, empty at start. Process baskets in input order. For each basket:

1. **Lines**: amount_i = price × qty. subtotal = sum of amount_i.
2. **Classify codes** in handed-over order. Look up the code in `coupons`:
   - not found -> reject "unknown".
   - `day > expiresDay` -> reject "expired" (valid when day <= expiresDay).
   - otherwise valid; keep by type.
   Unknown/expired do nothing else.
3. **Bogo** (at most one): on the line with the coupon's sku, free = floor(qty/2); amount = price × (qty − free). Done before everything else. (Valid bogo is never rejected.)
4. **Percent**: for each valid percent coupon, discount = sum over lines whose product dept equals the coupon dept of floor(amount_after_bogo × percent / 100). Use integer arithmetic. Pick the largest discount; ties -> smallest code in plain ASCII order (uppercase before lowercase, digits before letters; compare char by char). Apply only that one. Every other valid percent coupon is rejected "not-best" (even if its discount is 0). The reject is listed at that coupon's position in the handed-over order.
5. **Amount** (at most one valid): let base = sum of line amounts after bogo − percent discount.
   - If code is already in `redeemed` -> reject "used" (check this first).
   - Else if base < minSpendCents -> reject "below-minimum"; not redeemed.
   - Else take amountCents off, add the code to `redeemed`. Exactly minSpendCents qualifies. Undiscounted subtotal is irrelevant.
   - Expired/unknown amount codes never touch `redeemed`.
6. **Member**: after = base − amountCents (if used). Member discount = floor(after × 5 / 100) if member is non-null and (no amount coupon was used OR members[member] == "gold"); otherwise 0. A member ID missing from `members` is treated as no discount.
7. total = after − member discount; discount = subtotal − total.

Results are never negative in valid data; if one would be, clamp total at 0 and mention it.

## Outputs (beside input.json)
- `receipts.csv`: header `basket,subtotal,discount,total`, one row per basket in input order. Money as dollars with exactly two decimals, no sign: cents c -> `floor(c/100)` + `.` + two-digit `c mod 100` (e.g. 5 -> `0.05`, 2616 -> `26.16`). Basket id written as given. Newline-terminated lines, no quotes.
- `rejected-coupons.json`: JSON array of `{"basket":..., "code":"...", "reason":"..."}`, basket by basket in input order, within a basket in handed-over order. Reasons: `unknown`, `expired`, `not-best`, `below-minimum`, `used`. Use `[]` if none. Keep basket value with its original JSON type.

## Example
Basic member, codes: percent 10% dairy, amount 500/min 3000. Lines: 2 cheese @1595 (dairy), bread 245. Subtotal 3435. Percent: floor(3190×10/100)=319 -> base 3116 ≥ 3000, so amount applies -> 2616. Basic member with amount coupon: no 5%. Row: `B1,34.35,8.19,26.16`. No rejects.

## Final check
Re-verify each basket: row count equals basket count, discount = subtotal − total, every reject has a reason, floors applied per line (percent), once on the basket (member).
