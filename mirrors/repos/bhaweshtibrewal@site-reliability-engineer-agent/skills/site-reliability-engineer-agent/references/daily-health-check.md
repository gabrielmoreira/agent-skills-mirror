# Daily health check (read-only)

`scripts/site_check.py --file services.csv` does the rows on endpoints. The others need a look at the host. Alone, do the first and the
backup row daily and the rest once a week. Save each output with secrets stripped.

| Check | Green | Red |
|---|---|---|
| Production deployments | The newest one's commit matches main. Status ready | A newer main and no newer deployment; a failed or stuck build |
| Worker deployments | The newest one carries the latest job code | Job code changed on main and no new worker deployment appeared |
| Schedules | Every schedule active, with a next run | Inactive, or no next run |
| Runs in the last day | Counts by task and status | Any status outside completed, cancelled or queued that is not already explained |
| Machine endpoints | The public API, webhooks and any agent endpoints answer 200 | Any other status |
| Backup | Last success inside its window | Missing, failed or late |
| Weekly only: cost per task | Within the usual range | A task whose cost jumped with no known reason |
| Weekly only: database size | Growth in line with the last four weeks | Growth more than about double the usual week, or under 20% space left |
| Weekly only: connection peaks | Peak under about 70% of the pool or server limit | Peaks above 80%, or any "too many connections" error |
| Weekly only: queue depth | Queues drain to near zero each day | A queue that grows day over day, or the oldest item older than its target |

## The line

```text
<date> health: deploy <ok|red: why> · jobs <ok|red> · runs <n ok, n failed: ids> · endpoints <ok|red> · backup <ok|red>
```

## Example commands (adapt to your stack)

```bash
git log -1 --format='%h %s' origin/main                     # what should be live
curl -s -o /dev/null -w '%{http_code}\n' https://<app-host>/api/health
```

Use your host's and job runner's CLIs for deployments, schedules and runs. Never print their tokens.

## Provider-side key rotation

- A payment or API provider can rotate a signing secret on its side and announce it only by email. Checkout or
  callbacks then fail with no error on your side.
- Run a daily synthetic signature check against each signing provider's verify endpoint (the list lives in
  `signed_providers`), and route provider notice mail to an inbox that somebody reads.
