# Worked example: a migration that would stop the shop, then a feature in lanes

Everything here is invented.

## Part 1: six lines from a coding agent

The founder of a small shop app has 1.2 million orders. An agent wrote this file. All tests are green, because the test database has
twelve orders.

```sql
-- Written by a coding agent. All tests are green.
alter table orders add column public_id uuid not null default gen_random_uuid();
alter table orders add column currency text not null default 'EUR';
create index orders_customer on orders (customer_id);
alter table orders add constraint orders_customer_fk
  foreign key (customer_id) references customers (id);
alter table customers alter column phone set not null;
alter table customers rename column name to full_name;
```

```text
$ python3 scripts/migration_risk.py scripts/sample/031_orders.sql
scripts/sample/031_orders.sql: 6 statements read, 5 findings
  line 2: STOPS READS AND WRITES
    every row of orders is written again, because public_id gets its own value per row.
    Instead: Add the column without a default, set the default for new rows, fill the old rows in batches.
  line 4: STOPS WRITES
    building the index on orders blocks every insert and update until it is ready.
    Instead: CREATE INDEX CONCURRENTLY, in a file of its own outside a transaction.
  line 5: STOPS WRITES
    checks every row of orders while writes to both tables wait.
    Instead: ADD CONSTRAINT ... NOT VALID now, VALIDATE CONSTRAINT in the next file.
  line 7: STOPS READS AND WRITES
    reads every row of customers while nobody else can.
    Instead: ADD CONSTRAINT ... CHECK (col IS NOT NULL) NOT VALID, VALIDATE it in the next file, then SET NOT NULL skips the check.
  line 8: BREAKS RUNNING CODE
    code that is running now still asks for the old name in customers.
    Instead: Add the new column, write both, copy, switch the code, drop the old one later.
  No lock_timeout in this file. One long report can make it wait, and every visitor behind it. Start with: set lock_timeout = '3s';
```

**The read.** Five of six lines are a problem on a table this size. Line 3 is fine: a fixed default like `'EUR'` does not write the
table again. That is the one most people fear. Line 2 looks the same and is not.

**The same goal in three files.** File one, now:

```sql
-- The same goal, first of three files. Nothing here waits for more than a moment.
set lock_timeout = '3s';
alter table orders add column public_id uuid;
alter table orders alter column public_id set default gen_random_uuid();
alter table orders add column currency text not null default 'EUR';
alter table orders add constraint orders_customer_fk
  foreign key (customer_id) references customers (id) not valid;
alter table customers add constraint customers_phone_there check (phone is not null) not valid;
alter table customers add column full_name text;
```

```text
$ python3 scripts/migration_risk.py scripts/sample/031_orders_safe.sql
scripts/sample/031_orders_safe.sql: 7 statements read, 0 findings
  That covers locks and lost rows. It does not say the migration does what you want.
```

File two, on its own and outside a transaction: `create index concurrently orders_customer on orders (customer_id);`. Between two
and three: fill `public_id` and `full_name` for the old rows in batches of 5,000 by id. Ship code that writes both names.
File three, after the fill: `validate constraint` for both checks, then `phone set not null` and `public_id set not null`. The old
column `name` goes two weeks later.

**With 3,000 orders** the first file is fine at a quiet hour with `set lock_timeout = '3s'` on top, except the rename. That one breaks
running code at any size.

## Part 2: a feature in lanes at Company A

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
