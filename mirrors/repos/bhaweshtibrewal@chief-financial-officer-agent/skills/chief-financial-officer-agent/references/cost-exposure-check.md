# Cost exposure check

Use this before a launch, a marketing push or opening sign-up to the public.

## Table

| Provider | Plan (how read, date) | Limit that matters (quoted, page, date) | Usage now (date) | Unit cost of main job | Capacity before the limit | What happens at the limit |
|---|---|---|---|---|---|---|
| Hosting | | | | | | |
| Database | | | | | | |
| Email | | | | | | |
| Background jobs | | | | | | |
| File storage | | | | | | |
| AI model calls | | | | | | |

## Worked example (invented numbers)

A product sends a report by email every time a user exports data. A sample of 30 exports averaged 1.4 emails each.

- The email plan includes 20,000 messages a month. Each extra 1,000 costs $1.10.
- Sign-up, password reset and alert mail already use about 6,000 a month.
- That leaves 14,000, which is about 10,000 exports a month (measured, n = 30).
- If a script exports in a loop at the API's rate cap of 2 exports a minute, one account could send about
  4,000 emails a day (worst case). The included quota would be gone in under four days.
- If each free account may export 20 times a month, about 500 free accounts fit (planning).

Write all three figures. Never round a small sample into a trend.

## Safeguards

List what is live and what is not:

- [ ] A cap on jobs per account per month
- [ ] A limit on accounts per sign-up
- [ ] A bot check on sign-up
- [ ] A rate limit on the public API
- [ ] A daily cap on outgoing email
- [ ] An alert before each provider limit

## The risk line

```
Risk: <what can run unbounded>, bounded only by <what>. At <rate> it reaches <limit> in about <time> (planning).
```
