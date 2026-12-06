---
name: pager-rota
description: Assigns monitoring alerts to on-call engineers from a rota (input.json with rota and alerts of {id, service, minute}), grouping repeat alerts from one service into a single page, and writes pages.csv and page-load.json. Use when asked who was paged for each alert or how many pages each on-call engineer received.
---

# Pager rota

Assign every alert in `input.json`. Write exactly two files beside it, `pages.csv` and `page-load.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

Go through the alerts in listed order (minute order).

1. **Repeat joins the page:** if the alert's service had a previous alert and this one is **10 minutes or less** after that previous alert of the same service (10 included), it joins that service's page: same engineer, and the rota does **not** move. Measure from the service's *most recent* alert, not from the alert that opened the page. Alerts from other services in between do not matter.
2. **Otherwise it is a new page**, given to the next engineer in the rota. There is **one** rotation shared by all services: the first page goes to rota[0], the next new page to rota[1], and so on, wrapping back to the start after the last engineer.

## Output

`pages.csv`: header `alert,engineer`, one row per alert in input order.

`page-load.json`: an object with one key per rota engineer, **in rota order**, each the number of **pages** (not alerts) that engineer opened. Engineers with no pages get 0.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Keep a pointer into the rota and, for each service, its last alert minute and current engineer.
2. For each alert: gap to the same service's last alert ≤ 10 → same engineer; else take the pointer's engineer, count a page for them and move the pointer. Then update the service's last minute.
