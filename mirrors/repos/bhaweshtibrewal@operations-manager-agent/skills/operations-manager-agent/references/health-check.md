# Daily operations check

Endpoint health belongs to Site Reliability Engineer Agent (`site-reliability-engineer-agent`). Disk and build
machine cleanup belong to Build Machine Steward Agent (`build-machine-steward-agent`). This check only confirms that
their work ran and closes the operations items.

## Steps

1. **Confirm the reliability check ran today.** Read its latest log line. If it is missing or older than 24 hours,
   say so and ask Site Reliability Engineer Agent to run it.
2. **Confirm last night's backup result** was reported (alert channel or monitoring page). If you have no route, say
   so.
3. **Renewals due in 7 days:** run `python3 -I scripts/renewals.py accounts.csv --days 7`.
4. **Open access changes:** any offboarding or access request older than 2 working days.

## Log line

```
<time and zone> | reliability check <ran at time, or "missing"> | backup <result or "not checked, because ..."> | renewals due in 7 days <count> | open access items <count>
```

## Escalation

| Finding | Severity | Who |
|---|---|---|
| Reliability check missing for 24 hours | 2 | Site Reliability Engineer Agent and the operations lead |
| Backup failed or missing | 2 | Site Reliability Engineer Agent and the operations lead |
| A renewal due in 7 days with no decision | 2 | The leader, as one decision |
| An offboarding not finished in 2 working days | 2 | The operations lead |
