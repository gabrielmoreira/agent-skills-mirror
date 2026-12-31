# Service level objectives and alerts

Start with two or three objectives. Measure each from logs you already have.

## Pick the objectives

| Objective | Measure from existing logs | Example target |
|---|---|---|
| Availability | Share of requests to the main routes that return anything other than a 5xx | 99.5 percent over 28 days |
| Latency of the main route | Share of requests to the busiest user route that finish under a set time | 95 percent under 800 ms |
| Background job success | Share of jobs that finish without a final failure | 99 percent over 28 days |

Pick targets from what the logs show today, a little better than now. Never pick a target you cannot measure.

## Error budget

- The budget is what the target allows to fail. At 99.5 percent over 28 days, that is about 3 hours 20 minutes of
  failed requests' worth.
- Track how much is spent each week.
- **When the budget is spent:** freeze risky releases (new features, migrations) until the window recovers. Fixes for
  reliability still ship. The lead and the product owner agree this rule in advance and write it down.

## Alerts

- Alert only on symptoms users feel: errors, slowness, failed jobs, a dead backup. Not on CPU or memory on their own.
- Alert on the burn rate: page someone when the budget would be gone in hours, open a ticket when it would be gone in
  days.
- Every alert has an owner and a runbook link in its text.
- An alert that fired and needed no action gets fixed or deleted within a week.
