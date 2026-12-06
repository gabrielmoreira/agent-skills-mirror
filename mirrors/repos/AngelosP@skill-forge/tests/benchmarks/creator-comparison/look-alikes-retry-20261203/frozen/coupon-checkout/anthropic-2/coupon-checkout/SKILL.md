---
name: coupon-checkout
description: Re-run a day of grocery-store basket coupon decisions from input.json (products, coupons, members, baskets) following the coupon handbook (bogo, percent, amount coupons, member 5%), and write receipts.csv and rejected-coupons.json. Use whenever the user asks to re-run, audit, recompute or settle coupons/receipts/discounts for a day of baskets, even if they don't say "skill".
---

# coupon-checkout

You cannot run code, so do the arithmetic by hand, carefully, in whole integer cents. Never use decimals/floats until the final formatting step. Read `input.json` in the working folder (it has `day`, `products`, `coupons`, `members`, `baskets`), then process baskets **strictly in the order listed**, because amount-coupon redemption carries over from basket to basket.

Keep a running set `usedAmountCodes` (starts empty) across the whole day.

## Per-basket procedure

Work out each basket in a scratch file or in your reasoning, step by step. Do not skip steps; most errors come from ordering.

### 1. Subtotal
`subtotal = sum(priceCents × qty)` over the original lines (look up price by sku in `products`). Dept of a line comes from its product.

### 2. Screen every code, in the order handed over
For each code, look it up in `coupons` (exact, case-sensitive match):
- not found → reject `"unknown"`
- found and `day > expiresDay` → reject `"expired"` (equal to expiresDay is still valid)
- otherwise valid; keep it for the steps below.

Unknown/expired codes do nothing else (they never mark an amount code as used).

### 3. Bogo (free units first)
For the valid bogo coupon (at most one), on the line with its sku: `free = floor(qty / 2)`. Line amount = `price × (qty − free)`. Every other line amount = `price × qty`. If the sku appears on more than one line, apply per line (handbook says "on that line"). All later steps use these reduced line amounts.

### 4. Percent (only the best one)
For each valid percent coupon, compute its discount: for every line whose dept equals the coupon's dept, `floor(lineAmount × percent / 100)` (integer math, drop the fraction of a cent per line), then sum over lines. Pick the coupon with the largest discount; on a tie pick the smaller code in plain ASCII order (byte order: digits < uppercase < lowercase; compare character by character; a prefix sorts first), regardless of hand-over order. Every other valid percent coupon is rejected `"not-best"`. Percent discount applies to line amounts after bogo only (not to amount coupons). Let `A1 = sum of line amounts − percent discount`.

### 5. Amount coupon (at most one)
For a valid amount coupon, check in this order:
1. Code already in `usedAmountCodes` (redeemed by an earlier basket) → reject `"used"`.
2. `A1 < minSpendCents` → reject `"below-minimum"`. It is NOT redeemed, so don't add it to the used set; a later basket may use it. (Use A1, never the undiscounted subtotal. Exactly equal passes.)
3. Otherwise redeem: `A2 = A1 − amountCents`, add the code to `usedAmountCodes`, and remember "amount coupon used" = true for this basket.

If there is no amount coupon applied, `A2 = A1`.

### 6. Member discount
Look up `members[member]` (skip if member is null → no discount; if the ID is somehow absent from `members`, give no discount).
- gold: `memberDisc = floor(A2 × 5 / 100)` always.
- basic: same, but only if no amount coupon was used in this basket (a below-minimum/used/rejected amount coupon doesn't count as used); else 0.

`total = A2 − memberDisc`; `discount = subtotal − total`.

### 7. Record rejections
Collect `{basket, code, reason}` for rejected codes. Emit them ordered by hand-over order of `codes` within the basket (not by reason, not by code), even though the reasons were determined in different steps. So after steps 2–5, walk the basket's `codes` array once and output the rejection (if any) for each code.

## Money formatting
Cents → dollars with exactly two decimals using integer division: `D = cents div 100`, `C = cents mod 100` padded to 2 digits, e.g. 2616 → `26.16`, 5 → `0.05`, 0 → `0.00`. No currency sign, no thousands separators.

## Output files (beside input.json)
`receipts.csv`: header line `basket,subtotal,discount,total`, then one row per basket in input order, e.g. `7,34.35,8.19,26.16`. Write the basket value as it appears in input. No quoting.

`rejected-coupons.json`: a JSON array of `{"basket": <as in input>, "code": "...", "reason": "..."}`; reasons are exactly `unknown`, `expired`, `not-best`, `below-minimum`, `used`. Write `[]` if none. Must be valid JSON (no trailing commas).

## Worked example check
Basic member, percent 10% dairy, amount 500 off min 3000. 2 cheese at 1595 + bread 245: subtotal 3435; percent 319 → A1 = 3116 ≥ 3000 → A2 = 2616; amount used so no member 5% → total 26.16, discount 8.19.

## Before finishing
- Re-verify each basket's arithmetic a second time, especially floors and the A1-vs-minimum comparison.
- Confirm every row satisfies `discount = subtotal − total`, and the row count equals the basket count.
- Confirm amount codes are marked used only on successful redemption, and in basket order.
