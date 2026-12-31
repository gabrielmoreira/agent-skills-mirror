# Worked example: a slow main route on a Tuesday

Invented service, times and numbers.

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
| Actions | Add the index (database engineer, Friday). Add a query plan check to the release list (SRE lead, next Monday). |

Budget spent: 41 minutes of the month's 3 hours 20 minutes.
