# Worked example: a backup that was not one, then a slow Tuesday

Invented shops, times and numbers.

## "We have backups, a script runs every night"

One founder, a shop with 74 orders. The file of 27 December is there, 7 KB, no error in the log. Real output of
`python3 scripts/backup_check.py scripts/sample-backup.sql --live scripts/sample-live.csv --now "2026-12-31T06:00"`:

```text
  ok    whole: it has its proper end

  table                              in the file    live now
  public.orders                               60          74   14 fewer in the file
  public.customers                            12          15   3 fewer in the file
  public.product_photos                        9           9

  FAIL  live tables that are not in the file: auth.users
  LOOK  the newest row is from 2026-12-27 at 21:00 UTC (public.orders, column created_at). Restore this now and about 81 hours of work are gone
  FAIL  rows point to auth.users, which is not in the file: after a restore nobody can sign in
  LOOK  there are tables about files. The files themselves are not in a database backup: where is their copy?
  FAIL  open to every visitor after a restore, granted with no row level security: public.orders
```

What the founder learns in one minute: the nightly job has not run since the 27th (81 hours, 14 orders). The dump took one
schema and left out the sign-ins, so a restore would bring back a shop that nobody can enter. The photos have no copy at all. And
the last line is not about the backup: the live table of orders is open today.

What they do, in this order: switch on row level security for orders, dump both schemas, find out why the job stopped, copy the
photos, then `--restore` once.

## A slow main route on a Tuesday

## 1. Signal

10:42 UTC: the burn-rate alert for "main route under 800 ms" fires. At this rate the 28-day budget is gone in 9 hours.
The alert text links the runbook.

## 2. Incident record opened

Level: no data exposure, so this is a reliability incident, not a security one. Clocks started per
`references/incident-response.md`. Logs preserved before any change.

## 3. Status updates

10:50, 11:20 and 11:50 UTC on the status page: "Some pages are slow. We are working on it." Then "Faster again, we are
watching" at 12:05 and "Fixed" at 12:20.

## 4. Change card (summary)

| Field | Entry |
|---|---|
| Why | A new report query scans a whole table on every page load |
| Before | p95 latency 2.4 s on the main route |
| Command | Roll back deploy d-882 to d-881 (dry run checked first) |
| Proof | p95 back under 800 ms for 15 minutes |
| Rollback | Redeploy d-882 |

The human ran it at 11:58. p95 fell to 610 ms by 12:05.

## 5. Post-incident review (blame free)

| Section | Entry |
|---|---|
| Timeline | 09:30 deploy d-882. 10:42 alert. 11:58 rollback. 12:05 recovered. |
| What helped | The burn-rate alert fired 70 minutes before users wrote in. The runbook link worked. |
| What hurt | No query plan check before the deploy. |
| Contributing causes | A missing index on a new column. A test database too small to show the scan. |
| Actions | Add the index (Friday). Add a query plan check to the release list (next Monday). |

Budget spent: 41 minutes of the month's 3 hours 20 minutes.
