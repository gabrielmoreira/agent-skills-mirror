---
name: pager-rota
description: Assign monitoring alerts to on-call engineers from input.json (fields rota and alerts of {id, service, minute}) and write pages.csv and page-load.json. Use whenever the user mentions paging on-call engineers, a pager rota, alert assignment, or page load, even if they don't name the files.
---

# pager-rota

Read `input.json` in the working folder and write `pages.csv` and `page-load.json` beside it. You cannot run code, so work the assignment by hand, carefully, one alert at a time.

## The rule

An alert either continues an ongoing incident (same engineer as before) or starts a new one (next engineer in the rota).

1. Sort the alerts by `minute`, ascending (no two share a minute). Process them in that order.
2. Keep a **pointer** into `rota`, starting at the first engineer, and a **last-seen minute and engineer for each service**.
3. For each alert, look at the previous alert of the **same service**:
   - If one exists and `minute - its minute <= 10`, this is a **continuation**: assign the same engineer that alert got. The gap is measured from the previous alert of that service (not from the start of the incident), so a chain like 0, 8, 16 stays with one engineer. A gap of exactly 10 continues; 11 does not.
   - Otherwise it is a **new incident**: assign the engineer at the pointer, add 1 to that engineer's load, then advance the pointer by one, wrapping to the start of the rota after the last engineer.
4. Update that service's last-seen minute and engineer to this alert's (for both cases).

Continuations do not move the pointer and do not add to load. Load counts new incidents per engineer, not alerts.

## Output

`pages.csv`: header line `alert,engineer`, then one line per alert in processed (minute) order: `<id>,<engineer>`. No spaces, no quotes, newline-terminated lines.

`page-load.json`: one JSON object with every rota engineer as a key, in rota order, mapped to their load. Engineers with no new incidents appear with `0`. Use 2-space indentation.

If `alerts` is empty, write only the header and all-zero loads.

## Worked check (rota maya, tom, li)

db@0 new -> maya (pointer to tom); web@4 new -> tom; db@10 gap 10 continues -> maya; db@21 gap 11 new -> li; web@30 gap 26 new -> maya.
Load: maya 2, tom 1, li 1.

Before writing, re-verify each row against the rule, especially gaps of exactly 10 or 11, and that load values sum to the number of new incidents.
