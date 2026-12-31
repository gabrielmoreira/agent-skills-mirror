# Worked example (invented)

A two-person team on free plans. `limits.json` has four meters.

## Check before the first push

```text
$ python3 scripts/limits_guard.py check limits.json
ok       Deploys in the last 24 hours      4 / 20
WARN     CI minutes this month             1,520 / 2,000 (76%)  biggest: e2e.yml
NOT READ Email sends today                 script exited 1 (token expired)
NO CAP   Rows in the free database         41,200 / no cap set
```

## Trend

Ten saved runs this month. CI minutes went from 310 on day 3 to 1,520 on day 19: about 76 minutes a day. 480 minutes
left, so the cap is hit around day 25.

## Hand back

- CI minutes WARN: at this pace the cap is hit on day 25. The e2e workflow is 61% of the minutes. Suggest running it on
  the main branch only; the owner decides.
- Email meter NOT READ: the read-only token expired. Not counted as zero.
- Database rows: no cap yet. The owner reads it from the plan page and adds it with today's date.
