---
name: pager-rota
description: Assign monitoring alerts to on-call engineers from an input.json containing a rota and alerts (id, service, minute), producing pages.csv and page-load.json. Use whenever a task mentions paging on-call engineers, a pager rota, alert assignment, or input.json with rota/alerts, even if the rule isn't spelled out.
---

# pager-rota

Read `input.json` (in the working folder) and write `pages.csv` and `page-load.json` beside it. You can't run code, so do the steps by hand, carefully. The rule below was derived from the worked examples and reproduces all of them.

## The rule

Keep three pieces of state while walking through the alerts in order of `minute` (ascending; the input is normally already in that order):

- **pointer**: index into `rota` of the next engineer to receive a *fresh* page. Starts at 0.
- **last[service]**: for each service, the minute of its most recent alert (any alert, sticky or fresh) and the engineer who holds it.
- **load[engineer]**: count of fresh pages. Starts at 0 for everyone.

For each alert:

1. If the service has a previous alert and `minute - last_minute <= 10`, it's a **follow-up**: assign the same engineer as that previous alert. Do not touch pointer or load. (A gap of exactly 10 is a follow-up; 11 is not.)
2. Otherwise it's a **fresh page**: assign `rota[pointer]`, add 1 to that engineer's load, then advance pointer by 1, wrapping to 0 after the last engineer.
3. In both cases, set `last[service]` to this alert's minute and the assigned engineer. The gap is measured from the most recent alert on that service, not from the first one, so a steady stream of alerts every ≤10 minutes stays with one engineer.

Services are compared by exact string. Different services never share state, except through the shared pointer.

## Outputs

`pages.csv`: header line `alert,engineer`, then one row per alert, in minute order, `id,engineer`. No quotes, no blank lines, no extra columns.

`page-load.json`: a JSON object with every rota engineer as a key, **in rota order**, value = fresh-page count (0 if none). Follow-ups are not counted, so totals can be lower than the number of alerts. Use 2-space indentation like the examples.

If there are no alerts, write only the CSV header and all-zero loads.

## Worked check (example 1, rota maya, tom, li)

- db@0: fresh -> maya (pointer->1)
- web@4: fresh -> tom (pointer->2)
- db@10: gap 10 from db@0 -> follow-up, maya
- db@21: gap 11 from db@10 -> fresh -> li (pointer->0)
- web@30: gap 26 -> fresh -> maya

Load: maya 2, tom 1, li 1.

Before writing, re-verify each row's gap arithmetic, since an off-by-one at the 10/11 boundary is the most likely mistake.
