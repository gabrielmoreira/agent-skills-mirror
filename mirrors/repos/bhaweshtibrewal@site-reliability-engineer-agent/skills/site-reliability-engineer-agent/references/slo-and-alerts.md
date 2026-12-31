# SLOs and alerts

## Pick two or three SLOs

| SLO | Measures | Example target |
|---|---|---|
| Availability | Share of requests that succeed (not 5xx) | 99.9% over 30 days |
| Latency | Share of requests faster than a threshold | 95% under 500 ms over 30 days |
| Job success | Share of background jobs that finish without error | 99% over 30 days |

Pick what users feel. Measure at the edge or load balancer where you can.

## Error budget

The budget is what the target allows to fail. At 99.9% over 30 days that is about 43 minutes of full downtime or the same
share of failed requests. When the budget is spent, risky changes wait and reliability work goes first.

## Alert on burn rate, not single errors

Burn rate is how fast you spend the budget. A burn rate of 1 spends exactly the budget in 30 days.

| Alert | Condition (example) | Action |
|---|---|---|
| Page now | Burn rate above about 14 over the last hour (and still high over the last 5 minutes) | Wake someone. Likely an incident. |
| Ticket | Burn rate above about 6 over 6 hours | Look within the working day |
| Weekly note | Burn rate above 1 over 3 days | Plan a fix |

One failed request never pages anyone.

## Monthly alert review

| Alert | Fired | Needed action | Action taken | Keep, tune or delete |
|---|---|---|---|---|

- Every alert must lead to an action. If it fired and nobody acted, tune or delete it.
- An incident with no alert first means a missing alert. Add one.
- Count pages per on-call week. Many pages a week burns people out. Cut the noisy ones first.
