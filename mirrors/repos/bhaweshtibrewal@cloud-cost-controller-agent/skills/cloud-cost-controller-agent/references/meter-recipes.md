# Meter recipes

Each meter in `limits.json` is one allowance you could run out of. Pick the kind that matches where the number lives.

## static

You read the number yourself from a dashboard and type it in. Good for things with no API, such as a storage gauge.

```json
{"name": "Object storage (GB)", "kind": "static", "used": 3.2, "cap": 10}
```

Update `used` when you look. A stale static meter is worse than none, so add a `note` with the day you read it.

## command

Any command that prints one number, such as `2950` or `sent: 2,950`. Output with two numbers, a percent or `2.9k` is
NOT READ, because picking one would be a guess. The command runs without a shell, so pipes and `$VARS` do not expand. Wrap them in a small script if you need them.

```json
{"name": "Rows in the free database", "kind": "command", "command": ["./scripts/count_rows.sh"], "cap": 500000}
```

A command runs only with `--run-commands`. Without it the meter shows the command and is NOT READ. Read a `limits.json` that you did not
write before you add the flag. The command must only read. Never point a meter at something that writes, sends or charges.

## Ready meters: `scripts/meters.py`

One number, read only. The key stays in an environment variable. An error is NOT READ, never 0.

| Command | Reads | Needs | Source, read 31 Dec 2026 |
|---|---|---|---|
| `meters.py openrouter` | USD this UTC month for one key | `OPENROUTER_API_KEY`, the normal key | https://openrouter.ai/docs/api-reference/limits |
| `meters.py openai` | USD this month | `OPENAI_ADMIN_KEY`, an admin key | https://developers.openai.com/api/reference/resources/organization/subresources/audit_logs/subresources/usage |
| `meters.py anthropic` | USD this month up to yesterday | `ANTHROPIC_ADMIN_KEY`, an admin key of an organisation | https://platform.claude.com/docs/en/manage-claude/usage-cost-api |
| `meters.py postgres` | database size in MB | `DATABASE_URL` and `psql` | your own database |

The three provider meters were tested with invented answers in the documented shape, not with a live account. Compare the first
number with the dashboard. Anthropic calls that endpoint its older one and has a newer one in beta.

For anything else write a small script that prints one number and only reads.

## Trend

Keep each run: `python3 scripts/limits_guard.py check limits.json --run-commands --json > history/$(date +%F).json`. With two or more
files, burn rate = (used now minus used at the first file) divided by days between them. Days left = (cap minus used
now) divided by burn rate. Report it as "at this pace the cap is hit on day 23 of the window". Reset the history at
the start of each billing window.

## github-actions-minutes

Adds up CI minutes this calendar month across the signed-in account's own repos (or an org's, with `"org": "NAME"`), using `gh api`. By default only private repos
count, because public repos usually run free. Set `"private_only": false` if your plan counts both.

- Each run counts as its length in minutes, rounded up, since per-job billing usually rounds that way.
- GitHub Free gives 12 USD a month, not minutes (read 31 Dec 2026). At 0.006 USD for a Linux 2-core minute that is 2,000 minutes, the cap
  to use here. Windows costs 0.010 and macOS 0.062 a minute: https://docs.github.com/en/billing/reference/actions-runner-pricing
- It assumes one job per run. A workflow with a matrix of five jobs bills about five times what this shows. If you
  use matrices, lower the cap or treat the number as a floor.
- Runs that were skipped or waited for approval are not counted.
- Every private repo is asked, also one without a push for months, because a schedule there still uses minutes. Deploys: repos without a
  push in 2 days are not asked and the line says how many.
- No private repo visible is NOT READ, never 0.
- Larger runners and other operating systems often bill at a multiple. Check your plan page.

## github-deployments-24h

Counts deployment records GitHub holds for the account's repos in the last 24 hours. Hosting platforms that deploy
from GitHub usually write one record per deploy. Your host may count previews or redeploys GitHub never sees, so treat
this as a lower bound.

## github-last-run

Not a count. It reports the newest finished run of one workflow (for example a nightly test run) and flags it when it failed
or when no run happened inside `max_age_hours`.

```json
{"name": "Nightly tests", "kind": "github-last-run", "repo": "OWNER/REPO", "workflow": "ci.yml", "event": "schedule"}
```

## Thresholds

`warn` and `alert` at the top of the file are shares of the cap (0.7, 70 and 70% mean the same). The defaults are 0.7 and 0.9. A meter with no cap shows
`NO CAP` so you notice it is not protecting you yet.
