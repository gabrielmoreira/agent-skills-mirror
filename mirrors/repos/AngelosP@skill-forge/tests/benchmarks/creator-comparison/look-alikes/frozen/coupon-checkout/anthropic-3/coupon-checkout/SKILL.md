---
name: coupon-checkout
description: Re-run a day of grocery baskets through the store coupon handbook (bogo, percent, amount coupons, member 5% discount) from input.json, producing receipts.csv and rejected-coupons.json. Use whenever asked to recompute coupon decisions, receipts, totals or rejected coupons for baskets, even if the rules are restated in the prompt. Works by hand-calculation only; no scripts needed.
---

# coupon-checkout

Input: `input.json` in the working folder with `day`, `products` (sku, dept, priceCents), `coupons`, `members` (id -> "gold"/"basic"), `baskets` (basket, member, lines[{sku,qty}], codes[]). All money is integer cents. Output: `receipts.csv` and `rejected-coupons.json` next to input.json.

You cannot run code, so compute by hand, carefully, in integers. Read input.json fully first. Do each basket in the order given, because amount-coupon redemption carries over from earlier baskets. Keep a running set `redeemed` (amount codes already applied today), initially empty.

## Per basket procedure

**1. Lines.** For each line: price = product priceCents for the sku, dept = product dept, `amount = price * qty`. Subtotal = sum of amounts (before anything else). Treat each line entry separately.

**2. Classify each code, in the handed-over order.** Look the code up in `coupons` (exact match).
- Not found -> reject "unknown".
- Found and `day > expiresDay` -> reject "expired". (`day == expiresDay` is still valid.)
- Otherwise it is valid and goes on to its type's step. Unknown/expired codes do nothing else: they are never considered for best, never redeemed.

**3. Bogo (valid one, at most one).** On the line(s) with the coupon's sku: free units = floor(qty/2); reduce that line's amount by free * price. (5 -> 2 free, 4 -> 2, 1 -> 0.) Do this before percent. A bogo is never rejected once valid, even if it frees nothing.

**4. Percent (valid ones).** For each valid percent coupon, compute its discount against the post-bogo line amounts: for each line whose dept equals the coupon's dept, `floor(lineAmount * percent / 100)`; sum over lines. (Floor per line, not on the sum.) Pick the coupon with the largest discount; on equal discounts pick the smaller code in plain ASCII order (uppercase before lowercase, digits before letters, compare character by character). Apply only that one: subtract its discount from the basket. Every other valid percent coupon is rejected "not-best". A winner with discount 0 is still the winner. The discount is applied to the basket as a total; it does not change line amounts for other percent coupons (only one applies anyway).

**5. Running amount A** = sum of post-bogo line amounts − chosen percent discount.

**6. Amount coupon (valid one, at most one).** Check in this order:
- code already in `redeemed` -> reject "used" (do not look at the minimum).
- else if `A < minSpendCents` -> reject "below-minimum"; it is NOT redeemed, a later basket may still use it. Compare with the post-bogo, post-percent A, never the subtotal; `A == minSpendCents` passes.
- else apply: A = A − amountCents, add code to `redeemed`, and remember `usedAmount = true`.

**7. Member discount.** Applies if `member` is not null and the member's tier is found in `members`, AND (no amount coupon was applied in this basket OR tier is "gold"). A rejected amount coupon does not count as used. Discount = floor(A * 5 / 100) on A after all coupons including the amount coupon. total = A − that. (If member is null, or the ID is missing from `members`, no member discount.)

**8. Result.** `total = A − memberDiscount`; `discount = subtotal − total`.

## Output formats

`receipts.csv`: header line `basket,subtotal,discount,total`, then one row per basket in input order. Convert cents to dollars as `whole.cc`: integer part = floor(cents/100), then two digits of cents%100 with a leading zero if needed (5 -> `0.05`, 2616 -> `26.16`, 0 -> `0.00`). No currency sign, no quoting, no thousands separators. Write the basket id exactly as in input.

`rejected-coupons.json`: a JSON array of `{"basket": <id as in input>, "code": "...", "reason": "..."}`. Order: baskets in input order; within a basket, in the order the codes were handed over (not by code, not grouped by reason). This means you must record each rejected code's reason during steps 2–6 and then emit them sorted by position in `codes`. Reasons are exactly `unknown`, `expired`, `not-best`, `below-minimum`, `used`. Use `[]` if there are none.

## Working method (no code available)

- Before writing outputs, write a scratch file (e.g. `work-notes.md`) with one block per basket: line amounts, bogo effect, each percent candidate's discount, the winner, A, amount decision, member discount, total, and rejections. Redo any multiplication where a floor matters; floors are the usual source of off-by-one-cent errors.
- Track `redeemed` explicitly in the notes after every basket.
- Then write both output files from the notes, and re-check: row count equals basket count; each row has discount = subtotal − total; every code with a rejection appears once; the JSON is valid.

## Check against the example
Basic member, percent 10% dairy + amount 500/min 3000; 2 cheeses at 1595 + bread 245. Subtotal 3435; percent 319 -> A 3116 ≥ 3000 -> A 2616; amount used so a basic member gets no 5%; total 26.16, discount 8.19. A gold member would additionally get floor(2616*5/100)=130 off -> 24.86.
