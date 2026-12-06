---
name: pager-rota
description: Assign monitoring alerts to on-call engineers from input.json (rota + alerts with id/service/minute) and write pages.csv and page-load.json. Use whenever a task mentions paging on-call engineers, a pager rota, alert assignment, or page load, even if the rule is not spelled out.
---

# pager-rota

Read `input.json` in the working folder. Write `pages.csv` and `page-load.json` in the same folder. You can't run code, so follow the procedure by hand, carefully. The rule below was derived from worked examples and reproduces all of them.

## The rule

Process alerts in order of `minute`, earliest first. (They normally arrive already sorted; if not, sort. Minutes are unique.)

Keep this state:
- `pointer`: index into `rota`, starts at 0.
- For each service: `last_minute` (minute of the most recent alert for that service, of any kind) and `owner` (engineer who got that service's latest page).
- `load[engineer]`: starts at 0 for everyone in the rota.

For each alert:
1. If the service has been seen before and `minute - last_minute <= 10`, it is a **continuation**: assign it to the service's current `owner`. The pointer and load do NOT change.
2. Otherwise (first alert for the service, or gap of 11+ minutes) it is a **new page**: assign `rota[pointer]`, set the service's `owner` to that engineer, add 1 to that engineer's load, and advance `pointer` by 1, wrapping to 0 after the last engineer.
3. In both cases set the service's `last_minute` to this alert's minute. The gap is measured from the previous alert of the same service, not from the first one, so a steady stream of alerts spaced <=10 minutes apart stays with one engineer.

Assignment is plain round-robin over the rota order, not "least loaded". Don't rebalance or break ties by load.

## Outputs

**pages.csv**: header `alert,engineer`, then one row per alert, in processing order (minute order), `id,engineer`. No quoting or extra spaces, no blank trailing rows.

**page-load.json**: a JSON object with every rota member as a key, in rota order, value = number of new pages (step 2) they received. Continuations are not counted, so loads can sum to less than the number of alerts. Engineers with no pages get 0. Use 2-space indentation.

## Worked check

Rota maya, tom, li; db@0, web@4, db@10, db@21, web@30:
- db@0 new -> maya (pointer 1); web@4 new -> tom (pointer 2); db@10 gap 10 -> maya (continuation); db@21 gap 11 -> new -> li (pointer 0); web@30 gap 26 -> new -> maya.
- Load: maya 2, tom 1, li 1.

## Before finishing

Re-read your output: one CSV row per alert, every rota member in the JSON, and load values summing to the number of new pages. If the alerts array is empty, write only the CSV header and all-zero loads.
