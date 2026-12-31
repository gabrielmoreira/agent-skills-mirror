# Meter recipes

Each meter in `limits.json` is one allowance you could run out of. Pick the kind that matches where the number lives.

## static

You read the number yourself from a dashboard and type it in. Good for things with no API, such as a storage gauge.

```json
{"name": "Object storage (GB)", "kind": "static", "used": 3.2, "cap": 10}
```

Update `used` when you look. A stale static meter is worse than none, so add a `note` with the day you read it.

## command

Any command that prints a number. The first number in its output is used. Commas are ignored. The command runs
without a shell, so pipes and `$VARS` do not expand. Wrap them in a small script if you need them.

```json
{"name": "Rows in the free database", "kind": "command", "command": ["./scripts/count_rows.sh"], "cap": 500000}
```

The command must only read. Never point a meter at something that writes, sends or charges.

## More `command` recipes (read only)

Each provider's command changes over time. Check the provider docs today before you rely on one. Wrap pipes in a
small script, since meters run without a shell.

```json
{"name": "Other CI host minutes this month", "kind": "command", "command": ["./meters/ci_minutes.sh"], "cap": null,
 "note": "script calls the CI host's usage API with a read-only token; cap from the plan page"}
{"name": "Host deploys today", "kind": "command", "command": ["./meters/deploys_today.sh"], "cap": null,
 "note": "counts today's deployments from the host CLI list command"}
{"name": "Email sends today", "kind": "command", "command": ["./meters/email_sends.sh"], "cap": null,
 "note": "reads the email provider's usage endpoint"}
{"name": "AI provider spend to date (USD)", "kind": "command", "command": ["./meters/ai_spend.sh"], "cap": null,
 "note": "reads the provider's usage or cost endpoint with an admin read-only key"}
```

The script prints one number and nothing that spends, sends or writes.

## Trend

Keep each run: `python3 scripts/limits_guard.py check limits.json --json > history/$(date +%F).json`. With two or more
files, burn rate = (used now minus used at the first file) divided by days between them. Days left = (cap minus used
now) divided by burn rate. Report it as "at this pace the cap is hit on day 23 of the window". Reset the history at
the start of each billing window.

## github-actions-minutes

Adds up CI minutes this calendar month across the signed-in account's own repos (or an org's, with `"org": "NAME"`), using `gh api`. By default only private repos
count, because public repos usually run free. Set `"private_only": false` if your plan counts both.

- Each run counts as its length in minutes, rounded up, since per-job billing usually rounds that way.
- It assumes one job per run. A workflow with a matrix of five jobs bills about five times what this shows. If you
  use matrices, lower the cap or treat the number as a floor.
- Runs that were skipped or waited for approval are not counted.
- Repos with no push in the last `active_days` (default 45) are skipped to save API calls.
- Larger runners and other operating systems often bill at a multiple. Check your plan page.

## github-deployments-24h

Counts deployment records GitHub holds for the account's repos in the last 24 hours. Hosting platforms that deploy
from GitHub usually write one record per deploy. Your host may count previews or redeploys GitHub never sees, so treat
this as a lower bound.

## github-last-run

Not a count. It reports the newest run of one workflow (for example a nightly test run) and flags it when it failed
or when no run happened inside `max_age_hours`.

```json
{"name": "Nightly tests", "kind": "github-last-run", "repo": "OWNER/REPO", "workflow": "ci.yml", "event": "schedule"}
```

## Thresholds

`warn` and `alert` at the top of the file are shares of the cap. The defaults are 0.7 and 0.9. A meter with no cap shows
`NO CAP` so you notice it is not protecting you yet.
