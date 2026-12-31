# Worked example: one week of numbers at Company A

Invented company, invented numbers. It shows one week from definitions to hand-off.

## Definitions and schema

`docs/metrics.md` defines activation as "share of accounts created in the week that send a first invoice within 3
days". Schema check: `accounts.created_at` and `events.occurred_at` are both UTC timestamps.

## Queries

```text
$ python3 scripts/sql_guard.py sql/activation.sql sql/cohort.sql
sql/activation.sql: read-only
sql/cohort.sql: read-only
```

Run on the read replica inside a read-only transaction with a 30 second timeout. Outputs saved beside each file.

## Report (short)

```
Excluded: 14 accounts per the exclusions list (2026-05-06) · Period: 2026-05-04 to 2026-05-10

| Metric | This week | Last week | Observed or derived | Source |
| New accounts | 380 | 322 | observed | sql/activation.out.txt |
| Activation | 41% (156/380) | 46% (148/322) | derived | sql/activation.out.txt |
| Retention, week 4 | 28% | 29% | derived | sql/cohort.out.txt |
| Core action count | 5,912 | 5,604 | observed | sql/core.out.txt |
| Accounts on the annual plan | <5 | <5 | observed | billing export |
```

## Fall breakdown

Activation fell 5 points. By source: paid search grew from 58 to 125 new accounts (18 percent to 33 percent of all)
with activation of 22 percent (28/125). Paid search accounts for about 4 of the 5 points. Other sources: 50 percent
(128/255) against 51 percent last week.

## What moved since the last version

Last week's activation was first reported as 47 percent. Five test accounts, all activated, were added to the
exclusions list on 2026-05-06 and last week was re-run: from 153/327 to 148/322, 46 percent.

## Reconciliation

```
invoice_sent events vs invoices table (week): 5,912 vs 5,912. Gap 0. Explained: yes
```

## Hand-off

Report, the fall breakdown and the reconciliation line went to the product analyst. No interpretation added.
