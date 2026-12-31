# Reconciling sources

Run monthly and after any release that touches a source.

| Pair (fictional examples) | Expected | Usual reasons for a gap |
|---|---|---|
| Analytics "milestone reached" events per key, against milestone rows created by the app | Equal since the analytics key was set | Key unset at the time; a send timeout; backfilled rows that were never sent |
| Audit log "action went ahead" rows, against the matching events table rows | Equal per actor and space | A failed write that was logged but not retried |
| Completed job rows in the database, against the job platform's run list | Database at most the platform's count | Failed runs are not completions |
| A table, against its spreadsheet mirror | Equal counts | The mirror is best effort |

## Rules

- A gap is a fact to report, not a reason to edit either side.
- Never fix data by hand.
- Write each result on the report's data quality line.
- A gap you cannot explain goes to the product analyst.

## Result line

```
<pair>: <a> vs <b> (<period>). Gap <n>. Explained: yes (<reason>) | no (sent to analyst)
```

## Exclusions list

Keep one file, for example `excluded-accounts.csv`, with the columns `account_id, label, source, added_on`. Labels
describe the role, never a person: "test account", "proof run", "internal tester". Update it the same day a new test
or proof run happens. A test script can delete its users but leave an account row behind after a failed clean-up, so
check for leftovers.

## Ingest guards for external datasets

Run these before a number is taken from any dataset you did not produce (a vendor export, a public file, a partner
feed).

1. **Schema check.** Confirm every expected column or field is present with the expected type. Stop on a missing
   one.
2. **Row-count floor.** Refuse an import below the floor (default 100 rows, `row_count_floor` in
   `.crew/data-analyst-agent.md`). A tiny file usually means a failed or partial download.
3. **Count parsed ids, not file lines.** Quoted line breaks, headers and blank lines make line counts wrong.
4. **Checksum the stored copy.** Save a sha256 of the snapshot you used beside the result, so a later run can prove
   it read the same data.

## When two reports disagree on a count

Reconcile units and accounting first: the time zone, the window edges, unique versus total, accounts versus users and
which exclusions each side applied. Only then look for a data fault.
