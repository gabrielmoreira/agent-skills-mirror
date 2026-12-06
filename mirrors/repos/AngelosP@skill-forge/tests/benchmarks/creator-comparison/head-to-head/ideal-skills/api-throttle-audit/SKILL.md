---
name: api-throttle-audit
description: Replays an API gateway request log (input.json with windowSeconds, plans, defaultPlan, clients and requests) against per-client sliding-window rate limits and writes throttle-report.csv and refused.json. Use when asked to check, audit or replay a gateway or API request log against clients' rate limits or plans, or to find which requests should have been refused or throttled.
---

# API throttle audit

Replay the request log in `input.json` and work out which requests the gateway should have refused. Write exactly two files beside `input.json`: `throttle-report.csv` and `refused.json`. Do not change `input.json` and do not leave any other files behind.

## Input

`input.json` has:

- `windowSeconds`: whole number of seconds.
- `plans`: object, plan name → request limit.
- `defaultPlan`: a plan name.
- `clients`: object, client ID → plan name.
- `requests`: array of `{id, client, at}`. `at` is whole seconds since the log began. IDs are unique strings; client IDs are case-sensitive. **The log is not in time order.**

## Rules

1. **Replay order.** Process requests by ascending `at`. Requests with the same `at` keep their order in the log. Never break ties by ID.
2. **Plan.** A client not listed in `clients` is on `defaultPlan`. It is *not* unlimited. Its limit is `plans[plan]`.
3. **Window.** For a request at second `t`, count that client's already-replayed **accepted** requests with `at > t - windowSeconds` (strictly greater).
   - A request exactly `windowSeconds` earlier has dropped out.
   - Requests already replayed at the same second `t` do count.
4. **Decision.** Accept when that count is below the limit; otherwise refuse.
5. **Refused requests never count** toward later decisions.

## Outputs

### throttle-report.csv

- Header exactly: `client,plan,accepted,refused,refused_percent`
- One row per client that has at least one request (leave out listed clients with no requests).
- `plan`: the plan the client was on (`defaultPlan` for unlisted clients).
- `refused_percent`: `refused × 100 / (accepted + refused)` rounded to a whole number, **exact halves round up** (12.5 → 13, 37.5 → 38). Not banker's rounding, not truncation. Write it as a plain number (`13`, not `13%`).
- Sort by `refused` descending; equal `refused` by client ID ascending ASCII (plain code-point comparison, not locale).

### refused.json

A JSON array of refused request IDs (strings) in replay order. `[]` when nothing is refused.

## Worked check

`windowSeconds` 60, limit 2, one client with requests at 0, 10, 30, 60:

| at | accepted in (t−60, t] | result |
| --- | --- | --- |
| 0 | 0 | accept |
| 10 | 1 | accept |
| 30 | 2 | refuse |
| 60 | 1 (only 10; 0 has dropped out, 30 was refused) | accept |

## How to work it out

You cannot run commands, scripts or programs, so do the replay by hand, carefully, in your own reasoning. Do not create helper or scratch files in the folder.

1. Read `input.json`. Note each client's plan and limit (unlisted → `defaultPlan`).
2. List every request as `at · id · client`, sorted by `at`. For equal `at`, copy them in the order they appear in the log — check this twice, it is the easiest place to slip.
3. Go down the list one request at a time. Keep, per client, the list of **accepted** times only. For each request at `t`: cross out accepted times `≤ t − windowSeconds`, count what is left, accept if the count is below the limit, otherwise refuse (and do not add it to the list).
4. Tally accepted and refused per client; collect refused IDs in the order you met them.
5. Percent by hand: compute `refused × 100 ÷ total`. If the remainder is exactly half the divisor, round up; if more than half, round up; otherwise round down.
6. Order the rows, write both files, then re-read them against the rules (header, row order, rounding, no `%` sign, IDs as strings).
