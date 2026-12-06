---
name: pager-rota
description: "Use this skill when an on-call team needs monitoring alerts assigned to engineers from a rota: working out who gets paged for each alert, grouping repeat alerts for the same service into one incident, and counting page load per engineer. Typical inputs are an input.json with rota and alerts; outputs are pages.csv and page-load.json. Not for scheduling shifts or sending real pages."
---

# Pager rota assignment

Read `input.json` (same folder as the outputs) and write `pages.csv` and `page-load.json` beside it. Work by hand: no scripts are needed or required.

## Input
`{"rota": [names...], "alerts": [{"id", "service", "minute"}, ...]}`. Minutes are integers since the watch began; no two alerts share a minute.

## Rules
1. Process alerts in ascending `minute` order (normally the listed order).
2. For each alert, find the most recent earlier alert with the same `service`. Let `gap = minute - that alert's minute`.
   - If one exists and `gap <= 10`, the alert **continues that incident**: it gets the same engineer. No new incident, no load change. (Gap exactly 10 continues; 11 starts a new one.)
   - Otherwise (no earlier alert for the service, or `gap >= 11`) it **starts a new incident**.
3. A new incident goes to `rota[next mod N]`, where N = length of rota and `next` starts at 0. After assigning, `next = next + 1`. The pointer moves only on new incidents, never on continuations, and is global across services.
4. The gap is measured from the previous alert of the same service (the latest one, not the incident start), so a chain like 0, 8, 16 is one incident.
5. Load = number of **incidents** (not alerts) started per engineer.

## Outputs
- `pages.csv`: header `alert,engineer`, then one row per alert in the original input order, `id,engineer`. Comma-separated, no quotes, no spaces, newline-terminated.
- `page-load.json`: one JSON object, keys in rota order, value = incident count; include engineers with 0. Indent 2 spaces.

## Steps
1. Read input.json. Track `next`, and for each service its last minute and engineer.
2. Walk the alerts applying the rules; record engineer per alert id, and increment that engineer's load on new incidents.
3. Write both files. Re-check: row count equals alert count, load values sum to the number of incidents, and the 10/11 gap boundary was applied correctly.

## Edge cases
- Empty `alerts`: pages.csv is only the header; every load is 0.
- Empty `rota` with alerts: cannot assign; write nothing and tell the user.
- Duplicate rota names: treat each slot separately; merge counts under one key and mention it.
- Ids are copied verbatim; they are not used for ordering.

## Example
rota sam, eve; alerts dns@5, mail@6, dns@12, storage@13, mail@20.
- dns@5 new → sam (next=1); mail@6 new → eve (next=2); dns@12 gap 7 → sam; storage@13 new → rota[2 mod 2]=sam (next=3); mail@20 gap 14 → new → rota[3 mod 2]=eve.
- pages.csv rows: AL-420 sam, AL-421 eve, AL-422 sam, AL-423 sam, AL-424 eve. Load: `{"sam": 2, "eve": 2}` (formatted as multi-line JSON).
