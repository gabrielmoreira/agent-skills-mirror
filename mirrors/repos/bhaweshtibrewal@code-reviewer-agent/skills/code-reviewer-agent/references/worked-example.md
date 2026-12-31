# Worked example: one review at Company A

Invented company, invented code. It shows one review from diff to verdict.

## Intake

Change: "Members can export their own invoices as CSV." Diff: 214 lines across 5 files. Builder reports
`npm run typecheck` clean and `npx vitest run src/invoices` 12/12.

## Triggers

```text
$ python3 scripts/review_tools.py triggers change.diff
money: src/invoices/export.ts changes a line with 'invoice'
security: src/api/invoices/export/route.ts changes a line with 'permission'
```

So a money reviewer and a security reviewer join. No browser check: the UI change has no layout words.

## Findings

```text
src/api/invoices/export/route.ts:18 | Critical | the route reads ?account_id from the query and exports that account's invoices for any signed-in user | take the account from the session and ignore the query value
src/invoices/export.ts:41 | Major | a failed currency lookup falls back to "USD" with no log or test, so wrong totals ship silently | fail the export and log the invoice id, or add a test and an alert for the fallback
src/invoices/export.test.ts:9 | Minor | the test asserts the function was called, not the CSV content | assert the header row and one data row
```

Sibling sweep for the Critical: `src/api/receipts/export/route.ts:16` uses the same pattern. Added as a fourth finding
(Critical).

## Lint and verdict

```text
$ python3 scripts/review_tools.py lint findings.txt --root .
2 Critical, 1 Major, 1 Minor: BLOCKED (2 Critical)
```

## Fix round

The builder fixed both routes in the shared helper that reads the account, and the fallback now fails loudly. The
reviewer checked only the four findings. No new Critical. The Minor became a follow-up. Verdict: SAFE TO MERGE.
