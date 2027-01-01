# Service metrics

`scripts/due.py` works out first replies in working hours, what you can promise and the backlog. These are the others. Use
the median for times: one stuck ticket should not hide a good week. Under 20 of anything, show the count and no percent.

| Metric | How to compute |
|---|---|
| Time to resolution | median hours from received to solved, for tickets solved this week |
| Reopen rate | tickets reopened / tickets solved this week |
| Deadline misses | LATE lines, one sentence each: the ticket, the cause and the fix |
| Satisfaction | share of "good" answers with the reply count, only if you send a survey |

A number the system cannot give is written "not measured", with what would make it measurable.
