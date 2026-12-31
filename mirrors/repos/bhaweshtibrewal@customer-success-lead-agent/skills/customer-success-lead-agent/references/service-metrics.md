# Service metrics

Report each number weekly with last week beside it. Compute from the ticket system's export. Use the median, not the
average, for times: one stuck ticket should not hide a good week.

| Metric | How to compute | Ticket fields |
|---|---|---|
| First response time | median minutes from created to the first human or approved reply | created_at, first_reply_at |
| Time to resolution | median hours from created to solved, for tickets solved this week | created_at, solved_at |
| Backlog age | count of open tickets by age band: under 1 day, 1 to 3 days, over 3 days | status, created_at |
| Reopen rate | tickets reopened this week / tickets solved this week | status history |
| Deadline misses | tickets that passed their due time unsolved, by severity | due_at, solved_at, severity |
| Satisfaction score | share of "good" answers among survey replies, with the reply count | survey result |

Rules:

- Satisfaction only if the product actually sends a survey. With fewer than 20 replies, show counts, not a percent.
- Every deadline miss gets one line: the ticket, the cause and the fix.
- A metric the system cannot export is written "not measured" with what would make it measurable.
