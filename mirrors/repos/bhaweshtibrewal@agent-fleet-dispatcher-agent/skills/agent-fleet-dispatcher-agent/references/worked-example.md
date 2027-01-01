# Worked examples (invented)

## Example 1: three agents worked overnight

Mira runs an online bakery shop alone. Last night she had three agents build orders, coupons and a clean-up, each on its own
branch. Each one reported "done, tests pass". She asks: "Can I merge these?" The answer comes before any question:

```text
$ python3 scripts/land_check.py demo
base main. Checked: orders (3 files), coupons (4 files), tidy (3 files)
STOP  CONFLICT       orders and coupons: package.json
STOP  SAME NUMBER    orders adds db/0007_orders.sql, coupons adds 0007_coupons.sql
STOP  VERSION        zod is 3.25.0 in orders and 4.0.0 in coupons (package.json)
STOP  GONE           tidy removes lib/price.ts, orders still names it in lib/orders.ts
LOOK  TEST CUT       tidy: skip mark in tests/price.test.ts
LOOK  WRITTEN TWICE  formatMoney: orders in lib/orders.ts, coupons in lib/coupons.ts
4 STOP, 2 LOOK, 0 not checked. The tests were not run: run them after each merge.
```

Git itself would have shown her one of these six: the conflict in `package.json`. The others merge without a word.

What she is told, in order:

1. `tidy` switched off the price test. Read why before anything else. If the test failed after the move, the move is wrong.
2. One version of zod for both. 4.0.0 is a new major version, so take 3.25.0 now and move up later as its own job.
3. Merge `orders` first, run the tests. Rename `0007_coupons.sql` to `0008_coupons.sql`, merge `coupons`, run the tests.
4. In `tidy`, repair the import in `lib/orders.ts`, put the test back, keep one `formatMoney`. Merge it last.

## Example 2: a plan before the start

A small shop asks: "Add order export to CSV and PDF, plus a usage note in the help pages. It must ship today."

### 1. Size

Three areas (web app, PDF service, help pages) and a deadline. Size **L**. One line to the user: "Size L: three areas,
so a short plan, two waves, one review."

### 2. Plan file (`plan.txt`)

```text
GOAL: orders can be exported as CSV and PDF, with a help page
E1 | owner: web-builder | writes: web/orders/export.ts, web/orders/export.test.ts | needs: - | done: `npm test -- export` passes
E2 | owner: pdf-builder | writes: services/pdf/orders.py, tests/pdf/test_orders.py | needs: - | done: `pytest tests/pdf -q` passes
E3 | owner: docs-writer | writes: help/orders-export.md | needs: E1, E2 | done: help/orders-export.md exists
E4 | owner: reviewer | writes: none | needs: E1, E2, E3 | done: review/findings.md exists
GATES: none
```

### 3. Check

```text
$ python3 scripts/plan_check.py check plan.txt
PASS
wave 1: E1, E2
wave 2: E3
wave 3: E4
```

A first draft had `E3 ... done: docs look good`. The checker failed it as vague. The fix named the file.

### 4. Run

- Wave 1: E1 and E2 launch in one message, each in its own worktree.
- E2 hands back first: `STATE: done`, two commits, `FAILED-APPROACHES: none`.
- E1 hands back: `STATE: done`, `FAILED-APPROACHES: a streaming writer broke on empty tables; switched to a buffer`.
- Wave 2: E3 gets both note paths. Wave 3: one reviewer finds one issue (no header row on empty exports). One fix
  round, tests green.

### 5. Report up

```text
Shipped: CSV and PDF order export plus the help page, on branch orders-export.
Left: nothing.
Needs a person: none.
```
