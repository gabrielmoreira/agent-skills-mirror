# Worked examples (invented)

## Example 1: "Everything is free, am I safe?"

Mira's cake shop runs on four free plans. She expects 3,000 visits in December. The project is in the repo under `examples/bakery`:

```text
$ python3 scripts/first_wall.py examples/bakery --visits 3000 --mb 1.5 --deploys 12 --ci-minutes 4 --mails 400
 98%  STOPS     Netlify Free: 294 of 300 credits a month, credits (deploys, traffic and requests together). full at 3,157 visits a month
 40%  STOPS     Resend Free: 40 of 100 emails a day, emails. visits do not count
...
FIRST WALL: Netlify Free, credits (deploys, traffic and requests together), at 3,157 visits a month.
```

The sum by hand: 12 deploys x 15 = 180. 3,000 visits x 1.5 MB = 4.5 GB x 20 = 90. 120,000 requests at 2 for 10,000 = 24. Together 294 of 300.

What Mira hears: "Your shop goes dark at 158 visits more than you expect, in the best week of the year. The visitors are not the
reason: 180 of the 294 credits are your own deploys. Publish once a week in December and there is room for 6,315 visits. It
costs nothing. Second: your project at Supabase pauses after a week without activity, so do not leave the shop alone in January."

(4 deploys x 15 = 60. That leaves 240 credits. One visit costs 0.038: 240 / 0.038 = 6,315. The same with `--deploys 4`.)

## Example 2: meters through a month

A two-person team on free plans. `limits.json` has four meters.

### Check before the first push

```text
$ python3 scripts/limits_guard.py check limits.json
ok       Deploys in the last 24 hours      4 / 20
WARN     CI minutes this month             1,520 / 2,000 (76%)  biggest: e2e.yml
NOT READ Email sends today                 script exited 1 (token expired)
NO CAP   Rows in the free database         41,200 / no cap set
```

### Trend

Ten saved runs this month. CI minutes went from 310 on day 3 to 1,520 on day 19: about 76 minutes a day. 480 minutes
left, so the cap is hit around day 25.

### Hand back

- CI minutes WARN: at this pace the cap is hit on day 25. The e2e workflow is 61% of the minutes. Suggest running it on
  the main branch only; the owner decides.
- Email meter NOT READ: the read-only token expired. Not counted as zero.
- Database rows: no cap yet. The owner reads it from the plan page and adds it with today's date.
