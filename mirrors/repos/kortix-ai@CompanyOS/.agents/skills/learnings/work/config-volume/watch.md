---
title: Config v2 watch — the alarms an agent reads during the config volume rollout
status: alarms defined in `infra/terraform/compliance-monitoring/config-watch-alarms.tf` (plan item A4); thresholds from 7 days of prod data (A4.1, 2026-12-23)
owner: Dimitrije
updated: 2026-12-24
---

# Config v2 watch

## What it is

The first prod switch to the config volume regressed: API CPU spikes that
followed repeated git reads, and infra errors on the config path. Before a
wider rollout, prod runs a 72-hour watch with no error. The watch is 11
CloudWatch alarms in eu-central-1. They notify nobody: no alarm, OK or
insufficient-data action. An agent reads their state when asked. Every name
starts with `kortix-prod-euc1-config-watch-`.

The method, the route lists and the thresholds are in the header of
`infra/terraform/compliance-monitoring/config-watch-alarms.tf`. Every
threshold is a Terraform variable in that file.

## The alarms

The name is `kortix-prod-euc1-config-watch-<suffix>`. Each period is 5
minutes unless the row says otherwise. The thresholds come from 7 days of prod
data; the header of `config-watch-alarms.tf` has the distribution behind each.

| Suffix | ALARM means | Threshold | First query |
|---|---|---|---|
| `api-cpu-high` | The prod API web service used more than 85 % CPU on average over its tasks in each of 5 one-minute periods (AWS/ECS `CPUUtilization`, Average). INSUFFICIENT_DATA: the service sends no CPU data. | 85 % | `git-reads`, then `git-reads-by-workspace` |
| `git-reads` | The API started more git reads on workspace stores than the threshold in 5 minutes, summed over every workspace and process. INSUFFICIENT_DATA: the API build in prod does not write the `config_git_reads` line yet (see "Before the metric line is live"). | 30,000 | `git-reads-by-workspace` |
| `config-5xx-rate` | More than 2 % of the config, file and drive routes answered 5xx (at least 50 requests in the 5 minutes). | 2 % | `config-routes` |
| `config-latency-p95` | p95 of the config, file and drive routes was 10 s or more in 2 periods in a row: more than 5 % of the requests took at least 10 s. | 10 s | `config-routes` |
| `config-latency-p99` | The same for p99: more than 1 % took at least 20 s. The API answers 503 at 25 s. | 20 s | `config-routes` |
| `session-5xx-rate` | More than 2 % of session create and start answered 5xx (at least 20 requests in the 5 minutes). | 2 % | `session-routes` |
| `session-latency-p95` | p95 of session create and start was 15 s or more in 2 periods in a row: more than 5 % waited the whole hold. `/start` holds a request up to 15 s while the box boots. | 15 s | `session-routes` |
| `session-latency-p99` | p99 was 16 s or more in 2 periods in a row: more than 1 % ran past the hold. | 16 s | `session-routes` |
| `config-releases-errors` | More warn or error lines with `[config-releases]` (the config a box receives) than the threshold. | 3 | `error-lines` |
| `drives-errors` | The same for `[drives]` (config and files volumes). | 20 | `error-lines` |
| `repo-sync-errors` | The same for `[repo-sync]` (GitHub sync). | 10 | `error-lines` |

The config, file and drive routes are every path under
`/v1/{workspaces,projects}/<id>/` with a `/config` or `/files` part
(workspace config versions, changes, export, restore and archives, workspace
files, agent and session config, drive-sync and workspace-volume files), and
`/v1/drives*`: 97 routes of `tests/spec/routes.generated.json`. Session create
and start are `POST /v1/{workspaces,projects}/<id>/sessions` and
`POST /v1/{workspaces,projects}/<id>/sessions/<id>/start`. The filters match
the logged path, not the JSON after the duration: newer API builds add
`http_route` there, the build in prod on 2026-12-23 does not.

## What the log lines mean

The three error alarms count warn and error lines. The API writes a state
that heals itself as information, so a counted line means that something did
not heal, or that nobody expected it. A line names the storage code or the
database code of its cause, never a statement or a value. This holds from the
API release that contains the change of 2026-12-24; an older build also warns
for states that heal.

| Line | Level | Meaning |
|---|---|---|
| `[repo-sync] … storage turned folder writes away; they wait for the next pass` | info | Agents wrote at the same time. The next pass sends the files again. |
| `[repo-sync] … storage keeps turning folder writes away; the files are not synced` | warn | The same for 15 minutes. `codes` says why. |
| `[repo-sync] …` a stopped pass, storage or GitHub does not answer | info, warn from attempt 3 | One missed answer heals. An `unexpected` stop warns at once. |
| `[drives] session …: folders not attached yet` | info, warn when it stays | A folder the session may use is not mounted yet. Nobody holds a folder too much. |
| `[drives] REVOCATION: session … lost folders its box still holds` | warn, then error | Access was removed and the mount is still there. The API refuses the session's turns meanwhile. |
| `[drives] REVOCATION: stopping the box of session …` | warn | The folder did not leave the box for 5 minutes, so the box stops (stop reason `folder_access_lost`). |
| `[drives] the mount pass of … did not end within the prompt's budget`, `… lost the box's lease to another pass` | info | Another pass, or the drive worker, finishes the work. |
| `[config-releases] archive busy; the box asks again`, `… session tree still building; the box asks again` | info | The reason of a 503 the box retries. A steady run of them says the build queue is too small. |
| `[config-git-export] … export failed (tip_moved)` | info | The branch moved during the push. The next tick exports again. Every other code warns. |

Two answers to know when `config-5xx-rate` moves:

- The files of a session's own folder answer 409
  `workspace_volume_sync_pending` with `Retry-After` while the box stops or
  wakes. They answered 503 before. A 503 there is a storage failure, and a
  `[workspace-volume]` line names its code. No alarm counts that prefix: search
  for it.
- The 503 of a busy archive and of a session tree that is still building still
  count in `config-5xx-rate`. Look for the two information lines above before
  you call it an outage.

## Commands

Every command needs AWS credentials for the Kortix account that can read
CloudWatch in eu-central-1 (`aws login`, then `AWS_PROFILE`). All of them are
reads.

State now:

```bash
aws cloudwatch describe-alarms --region eu-central-1 \
  --alarm-name-prefix kortix-prod-euc1-config-watch- \
  --query 'MetricAlarms[].[AlarmName,StateValue,StateUpdatedTimestamp,StateReason]' \
  --output table
```

Every state change in the last 72 hours (CloudWatch keeps 30 days):

```bash
since=$(date -u -d '-72 hours' +%FT%TZ 2>/dev/null || date -u -v-72H +%FT%TZ)
aws cloudwatch describe-alarm-history --region eu-central-1 \
  --history-item-type StateUpdate --start-date "$since" \
  --query "AlarmHistoryItems[?starts_with(AlarmName, 'kortix-prod-euc1-config-watch-')].[Timestamp,AlarmName,HistorySummary]" \
  --output table
```

The number of times a watch alarm went to ALARM in that window (0 is the
goal):

```bash
aws cloudwatch describe-alarm-history --region eu-central-1 \
  --history-item-type StateUpdate --start-date "$since" \
  --query "length(AlarmHistoryItems[?starts_with(AlarmName, 'kortix-prod-euc1-config-watch-') && contains(HistorySummary, 'to ALARM')])"
```

CPU of the web service, fleet average (the alarm) and busiest task, per 5 minutes:

```bash
aws cloudwatch get-metric-statistics --region eu-central-1 \
  --namespace AWS/ECS --metric-name CPUUtilization \
  --dimensions Name=ClusterName,Value=kortix-prod-euc1 Name=ServiceName,Value=kortix-prod-euc1 \
  --statistics Average Maximum --period 300 --start-time "$since" \
  --end-time "$(date -u +%FT%TZ)" --output table
```

## What "72 hours with no error" means

The watch can start only on a prod build without bursts of git reads. On the
build in prod on 2026-12-23, `git-reads` and `api-cpu-high` fire on such
bursts several times a day; a fix is on `dev`. Check the query `git-reads`
over the last 24 hours first: no 5-minute bin above the threshold.

The watch passes when all of these hold for 72 hours in a row:

1. No `kortix-prod-euc1-config-watch-*` alarm went to ALARM. The count
   command above prints `0` for the 72 hours.
2. At the end, every watch alarm is OK. One exception: `git-reads` may be
   INSUFFICIENT_DATA while the API build in prod does not write the metric
   line. Then the query `git-reads` must stay below the threshold in every
   5-minute bin of the window.
3. `api-cpu-high` was never INSUFFICIENT_DATA for longer than 10 minutes. No
   CPU data means the alarm watched nothing.
4. The prod outage alarms (`kortix-prod-euc1-api-latency-p95`,
   `kortix-prod-euc1-api-5xx-rate`, `kortix-prod-euc1-gateway-5xx-rate`,
   `prod-outage-alarms.tf`) did not go to ALARM either. They page a person,
   so a person already knows.

An ALARM restarts the 72 hours. The new window starts when the alarm is OK
again and its cause is written down. A false alarm (a threshold below normal
traffic) is fixed by a threshold change that cites the 7-day query, and the
72 hours restart after it is applied.

## Logs Insights queries

Run each against the log group `/ecs/kortix-prod-euc1` in eu-central-1, in
the console or with the CLI:

```bash
qid=$(aws logs start-query --region eu-central-1 --log-group-name /ecs/kortix-prod-euc1 \
  --start-time "$(date -u -d '-72 hours' +%s 2>/dev/null || date -u -v-72H +%s)" \
  --end-time "$(date -u +%s)" --query-string "$QUERY" --query queryId --output text)
sleep 20; aws logs get-query-results --region eu-central-1 --query-id "$qid"
```

A query scans every byte of the time range. Use the shortest range that
answers the question.

`git-reads`: git reads per 5 minutes over every workspace. It reads the
per-workspace lines, so it works on every API build, also before the metric
line is live. A parsed field must not have the name of a JSON field (`reads`):
Logs Insights refuses the query.

```
filter @message like "] config git reads {"
| parse @message /"reads":(?<n>\d+)/
| stats sum(n) as git_reads by bin(5m)
| sort git_reads desc
| limit 20
```

`git-reads-by-workspace`: which workspaces and which process roles read
through git, and which git commands (narrow the time range to the alarm):

```
filter @message like "] config git reads {"
| parse @message /"project_id":"(?<workspace>[^"]+)","reads":(?<n>\d+),"by_op":(?<ops>\{[^}]*\})/
| parse @message /"process_role":"(?<role>[a-z]+)"/
| stats sum(n) as git_reads, count(*) as windows, latest(ops) as last_ops by workspace, role
| sort git_reads desc
| limit 20
```

`git-reads-metric`: the line the `git-reads` alarm reads (after the API
release that writes it):

```
filter kortix_metric = "config_git_reads"
| stats sum(reads) as git_reads, max(projects) as max_workspaces by bin(5m), process_role
```

`config-routes`: requests, 5xx, p95 and p99 of the config, file and drive
routes, per 5 minutes. To find the path that moves them, change
`by bin(5m)` to `by method, path` (a path holds workspace ids: keep the
output local):

```
filter @message like "Request completed: "
| parse @message /Request completed: (?<method>\S+) (?<path>\S+) (?<status>\d+) (?<ms>\d+)ms/
| filter path like /^\/v1\/(workspaces|projects)\/.*\/(config|files)/ or path like /^\/v1\/drives/
| parse @message /Request completed: \S+ \S+ (?<err>5\d\d) /
| stats count(*) as requests, count(err) as errors_5xx, pct(ms, 95) as p95_ms, pct(ms, 99) as p99_ms by bin(5m)
| sort p95_ms desc
| limit 20
```

`session-routes`: the same for session create and start:

```
filter @message like "Request completed: POST "
| parse @message /Request completed: (?<method>\S+) (?<path>\S+) (?<status>\d+) (?<ms>\d+)ms/
| filter path like /^\/v1\/(workspaces|projects)\/.*\/sessions(\/.*\/start)?$/
| parse @message /Request completed: \S+ \S+ (?<err>5\d\d) /
| stats count(*) as requests, count(err) as errors_5xx, pct(ms, 95) as p95_ms, pct(ms, 99) as p99_ms by bin(5m)
| sort p95_ms desc
| limit 20
```

`error-lines`: the warn and error lines the three error alarms count, per
prefix. Change `by prefix, bin(5m)` to `by prefix, text` for the top
messages. The two `console.log` lines of config-releases carry no level, so
their text excludes them:

```
filter @message like /\[(config-releases|drives|repo-sync)\]/
| filter @message not like /\[(INFO|DEBUG)\]/
| filter @message not like /\[config-releases\] pruned/ and @message not like /broadcast listening/
| parse @message /\[(?<prefix>config-releases|drives|repo-sync)\] (?<text>.{0,120})/
| stats count(*) as lines by prefix, bin(5m)
| sort lines desc
| limit 20
```

## Before the metric line is live

The `git-reads` alarm reads one JSON line per API process and minute:
`{"kortix_metric":"config_git_reads","reads":11,"projects":2,"window_s":60,"process_role":"web"}`
(`apps/api/src/lib/config-git-reads.ts`). It reaches prod with the API
release that contains the config watch change. Check that the line exists:

```bash
aws logs filter-log-events --region eu-central-1 --log-group-name /ecs/kortix-prod-euc1 \
  --filter-pattern '{ $.kortix_metric = "config_git_reads" }' \
  --start-time "$(( ($(date -u +%s) - 3600) * 1000 ))" --max-items 1 \
  --query 'events[].message' --output text
```

No line: the alarm shows INSUFFICIENT_DATA, and the query `git-reads` is the
measure.

## How the thresholds were set (A4.1), and how to set them again

The method of `prod-outage-alarms.tf`: replay each alarm over 7 days of prod
data and set its threshold so it fires on the regressions of those days and
not on normal traffic.

1. Take 7 days, read-only. CPU: `get-metric-data` for `CPUUtilization`
   Average and Maximum at `--period 60`. The rest: Logs Insights, one query
   per day in parallel (a 7-day scan of the API log is large). Export the
   credentials once (`eval "$(aws configure export-credentials --format env)"`):
   many CLI processes that each refresh an `aws login` token get `429`.
2. For each alarm, compute its metric in every evaluation period. For a
   latency alarm, that is the share of requests at or above T per 5 minutes,
   for several T: add one `parse` per T that captures only a long enough
   duration, such as `(?<a10>\d{5,})ms` for 10 s, and `count()` it.
3. Replay the alarm: the guard, the threshold, and the periods in a row. List
   the times it would have fired. Pick the threshold whose firings are the
   regressions of the week (switch windows, brownouts, CPU saturation) and
   never a quiet day.
4. Write the method and the numbers into the header of
   `config-watch-alarms.tf` (percentiles, seconds, percentages; no request
   counts) and change the variable defaults.

## Before a merge that changes the alarms

A merge to `dev` applies `compliance-monitoring` to prod
(`terraform-apply-global.yml`). Before it:

1. Run `terraform fmt -check`, `terraform validate` and `terraform test` in
   `infra/terraform/compliance-monitoring` (`terraform init -backend=false`
   first).
2. Run `python3 -I infra/terraform/compliance-monitoring/scripts/check_config_watch_patterns.py`.
   It sends every pattern and synthetic lines in the API's formats to
   `aws logs test-metric-filter` (read-only). It must print `ok` for all 12
   filters.
3. CloudWatch allows 5 metric filters with a regex per log group, and the
   watch uses 4. The other filters with a regex must be at most 1:

   ```bash
   aws logs describe-metric-filters --region eu-central-1 --log-group-name /ecs/kortix-prod-euc1 \
     --query "metricFilters[?contains(filterPattern, '%')].filterName"
   ```

## When the rollout ends

Delete `config-watch-alarms.tf`, `tests/config_watch_alarms.tftest.hcl` and
`scripts/check_config_watch_patterns.py` in one change. The metric line in
`config-git-reads.ts` goes with the git read path (P9).
