---
name: pager-rota
description: "Use this skill when you need to assign monitoring alerts to on-call engineers from a rota, producing a paging list (pages.csv) and per-engineer page load (page-load.json) from an input.json with rota and alerts (id, service, minute). Covers on-call paging, alert routing, round-robin rota assignment with repeat alerts on the same service staying with one engineer. Not for building shift schedules or sending real pages."
---

# pager-rota

Assign each alert to an engineer on the rota. Do it by reading and writing files only; no commands are needed.

## Inputs
`input.json` in the working folder:
- `rota`: array of engineer names, in rota order.
- `alerts`: array of `{id, service, minute}`, in arrival order. Minutes are integers and unique.

If `input.json` is missing or lacks `rota`/`alerts`, stop and tell the user. Do not invent data.

## Rules
Process alerts in ascending `minute` (normally the listed order). Keep:
- `pointer`: integer index into `rota`, starts at 0.
- For each service: `lastMinute` and `owner` (engineer of its latest alert).

For each alert `a`:
1. If the service has been seen and `a.minute - lastMinute[service] <= 10`, it continues the incident: engineer = `owner[service]`. Do NOT move `pointer` and do NOT change the load. A gap of exactly 10 continues; 11 starts a new incident.
2. Otherwise it is a new incident: engineer = `rota[pointer]`; then `pointer = (pointer + 1) mod len(rota)`; `load[engineer] += 1`; `owner[service] = engineer`.
3. In both cases set `lastMinute[service] = a.minute` (the window slides from the most recent alert of that service, not the first).

Services are independent of each other except through the shared `pointer`.

## Output (same folder as input.json)
- `pages.csv`: header line `alert,engineer`, then one line `id,engineer` per alert in the input's listed order. No quotes, no spaces, newline-terminated.
- `page-load.json`: one JSON object with every rota name as a key, in rota order, value = number of new incidents (step 2 count, NOT number of alerts). Engineers never assigned get `0`. Use 2-space indentation.

## Edge cases
- Empty `alerts`: `pages.csv` is just the header; `page-load.json` has all zeros.
- Empty `rota` with alerts: stop and report; nothing can be assigned.
- Duplicate rota names: treat as one engineer per entry position but merge counts under the name; mention it to the user.
- Unsorted alerts: process by minute, still write CSV rows in listed order.

## Worked example
rota `[maya, tom, li]`; alerts db@0, web@4, db@10, db@21, web@30.
- db@0: new → maya (pointer→1). web@4: new → tom (pointer→2). db@10: gap 10 → maya, no change.
- db@21: gap 11 → new → li (pointer→0). web@30: gap 26 → new → maya.

pages.csv rows: AL-201 maya, AL-202 tom, AL-203 maya, AL-204 li, AL-205 maya.
page-load.json: `{"maya": 2, "tom": 1, "li": 1}` (maya has 3 pages but 2 incidents).

## Check before finishing
Re-walk the alerts once, confirming load values sum to the number of new incidents and the CSV has one row per alert.
