# Worked examples

One per tier, plus a bug, from one grocery-ordering app.

## XS: delivery fee on the receipt

About 40 lines in one module. Triggers: none. One issue, minimal template: "Receipts show the delivery fee".

## S: favourite shops

A table, an endpoint, a heart button, and a sort: about 200 non-test lines over 6 files in one deployable. Triggers: none. One issue, "Customers can favourite shops and see them first". Table, API, and button are layers, never issues of their own.

## M: scheduled deliveries

Contract: slots at checkout; 20 orders per slot; full slots unavailable; reschedule until 2 hours before; couriers see orders by slot; at most 150 ms added to checkout at p95. About 900 lines across checkout, ordering, and the courier app. Triggers: size, feature flag. Parent "Scheduled deliveries" with

1. "Customers can book a delivery slot at checkout": tracer bullet behind `scheduled_delivery`, slots shown to couriers as a plain list. Real app: pick tomorrow's 10:00 slot and pay, and the order page shows it. Performance: checkout p95 on the 500-order seed, baseline on main first, fails above baseline plus 150 ms. Trigger: size.
2. "Full slots can't be booked". Blocked by 1. Trigger: size, business rule.
3. "Customers can reschedule until 2 hours before". Blocked by 1; parallel with 2 (order page, not slot service). Trigger: size, path.
4. "Couriers see orders grouped by slot". Blocked by 1; parallel with 2 and 3 (courier app only). Trigger: size, interface.
5. "Remove the scheduled_delivery flag". Blocked by 2, 3, 4. Trigger: feature flag.

## L: moving payments to a new provider

Checkout, refunds, a card migration, and an ordered rollout, with one open question: whether provider B can import provider A's card tokens. Triggers: unknowns, refactor first, release ordering, feature flag. Parent "Payments move to provider B", re-planned when the spike closes, with

1. "Decide how saved cards move to provider B": spike, 2 days, output an ADR. Trigger: unknowns.
2. "Checkout charges through one payment interface": behavior-preserving, tests only. Parallel with 1. Trigger: refactor first.
3. "New payments go through provider B behind a flag": tracer bullet. Real app: with the flag on and the sandbox timing out once, pay, and the sandbox shows one charge. Blocked by 1, 2. Trigger: release ordering (expand).
4. "Saved cards are migrated to provider B". Blocked by 3. Trigger: release ordering (migrate), data.
5. "Refunds of provider A payments still work". Blocked by 2; parallel with 3 and 4 (refund service only). Trigger: variants.
6. "Provider A is switched off". Blocked by 4, 5. Trigger: release ordering (contract).
7. "Remove the provider_b flag". Blocked by 6. Trigger: feature flag.

## XL: "Marketplace"

Seller onboarding and payouts, reviews, a search rewrite, and loyalty: four features that each ship alone. No issues: recommend four contracts, in order, and which can be designed in parallel.

## Bug: orders charged twice on retry

S by size, moved to M by one trigger, data repair: 31 customers were charged twice. Parent "Payment retries charge twice" with

1. "A payment retry never charges twice": a failing test that times out the first call and asserts one charge, then the fix. Real app: pay while the payment stand-in times out once, and the order shows one charge.
2. "Customers charged twice last month are refunded": a one-off script with a dry run and a report. Parallel with 1 (no shared files). Trigger: data repair.
