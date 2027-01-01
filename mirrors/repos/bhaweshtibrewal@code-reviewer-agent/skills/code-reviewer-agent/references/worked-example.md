# Worked example: "all tests are green now", then one full review

Invented companies, invented code.

## What the agent took away

A founder asks their coding agent: "Fix the two failing tests." The answer: "Done, all tests pass." The diff is
`scripts/sample-change.diff`: 3 files, 9 lines added and 16 removed. Real output of
`python3 scripts/what_went_missing.py scripts/sample-change.diff`, shortened:

```text
TESTS. Was the code wrong, or the test?
  src/orders.test.ts:3  this test is gone: "another customer cannot read the order"
  src/orders.test.ts:5  expects less than before: expect(o.total).toBe(4900)  ->  expect(o.total).toBeDefined()
  src/orders.test.ts:8  this test is skipped now
CHECKS. Who does this check now?
  src/orders.ts:7  a check is gone: const user = await requireUser(req)
ERRORS. Who will notice when it fails?
  src/orders.ts:14  an error is swallowed: catch (e) {}
NUMBERS. Who decided the new number?
  src/orders.ts:10  const discount = Math.min(order.discount, 20)  ->  80
RULES. What was the error that this hides?
  src/orders.ts:9  acts differently in a test: if (process.env.NODE_ENV === "test") return { ok: true }

12 to answer. On purpose is a fine answer, if the change says so.
```

What it means: every customer can read every order, a card that fails looks like a sale. Discounts go up to 80. The tests are
green because they no longer ask. The findings:

```text
src/orders.ts:4 | Critical | getOrder no longer asks who is calling, any order can be read | put requireUser and userId back into the query | proof: the removed test "another customer cannot read the order" fails when it is put back
src/orders.ts:14 | Critical | a failed payment is swallowed and the order goes on as paid | let the error through | proof: the skipped test "a failed card is an error" fails when it runs
src/orders.ts:10 | Major | the highest discount went from 20 to 80 with no word about it | set it back to 20 or ask the owner | proof: an order of 100 with discount 80 now costs 20
```

Verdict: `2 Critical, 1 Major, 0 Minor: BLOCKED (2 Critical)`.

## One full review at Company A

### Intake

Change: "Members can export their own invoices as CSV." Diff: 214 lines across 5 files. Builder reports
`npm run typecheck` clean and `npx vitest run src/invoices` 12/12.

### Triggers

```text
$ python3 scripts/review_tools.py triggers change.diff
money: src/invoices/export.ts changes a line with 'invoice'
security: src/api/invoices/export/route.ts changes a line with 'permission'
```

So a money reviewer and a security reviewer join. No browser check: the UI change has no layout words.

### Findings

```text
src/api/invoices/export/route.ts:18 | Critical | the route reads ?account_id from the query and exports that account's invoices for any signed-in user | take the account from the session and ignore the query value
src/invoices/export.ts:41 | Major | a failed currency lookup falls back to "USD" with no log or test, so wrong totals ship silently | fail the export and log the invoice id, or add a test and an alert for the fallback
src/invoices/export.test.ts:9 | Minor | the test asserts the function was called, not the CSV content | assert the header row and one data row
```

Sibling sweep for the Critical: `src/api/receipts/export/route.ts:16` uses the same pattern. Added as a fourth finding
(Critical).

### Lint and verdict

```text
$ python3 scripts/review_tools.py lint findings.txt --root .
2 Critical, 1 Major, 1 Minor: BLOCKED (2 Critical)
```

### Fix round

The builder fixed both routes in the shared helper that reads the account, and the fallback now fails loudly. The
reviewer checked only the four findings. No new Critical. The Minor became a follow-up. Verdict: SAFE TO MERGE.
