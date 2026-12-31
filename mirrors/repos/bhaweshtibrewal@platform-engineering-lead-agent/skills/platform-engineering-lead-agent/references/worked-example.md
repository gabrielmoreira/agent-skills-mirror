# Worked example (invented)

Company A runs a reporting app for small shops. Plan line: "Shop owners can export a month of orders as CSV. Done in
two weeks. Gate: independent review because it reads personal data."

## What is true today

- Orders live in one table with a shop id (db/schema.sql:40).
- The orders route checks the shop id from the session (api/orders/list.ts:12).
- Background jobs run on a queue with a dedupe key (jobs/queue.ts:8).
- Unknown: how large the biggest month is. Asked the owner for a row count.

## Lanes

| Lane | Owner type | Writes | Depends on | Parallel? |
|---|---|---|---|---|
| A | database engineer | migrations/0042_export_jobs.sql, rollback, proof | none | yes |
| B | backend engineer | api/exports/** | A merged locally | after A |
| C | runtime engineer | jobs/exports/** | B | after B |

## Review findings on lane B

- `api/exports/create.ts:18, Critical, shop id read from the request body, use the session shop id`
- `api/exports/create.ts:44, Major, no limit on date range, cap at 31 days`
- `api/exports/create.ts:60, Minor, error message names the table, use a generic message`

The fix round cleared all three. The security engineer probed with another shop's session: 404 as expected. The
security lead approved.

## Performance

| Metric | Before | After | Budget |
|---|---|---|---|
| Export job duration, 40,000 rows | 95 s | 18 s | 30 s |

Method: staging, the invented 40,000-row shop, the same command three times. Change: one batched query instead of one
query per order.

## Merge note

What: CSV export of one month of orders. Why: the plan line above. Risk: personal data in files, so links expire in
24 hours. Rollback: revert the commit, then apply the rollback file. Production steps, in order: apply migration 0042
after the read-only checks, then deploy.
