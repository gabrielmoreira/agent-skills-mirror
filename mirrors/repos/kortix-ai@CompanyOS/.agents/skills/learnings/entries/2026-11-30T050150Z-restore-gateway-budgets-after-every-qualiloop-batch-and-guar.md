---
recorded: 2026-11-30T05:01:50Z
incident_date: 2026-11-30
---
# Restore gateway budgets after every QualiLoop batch, and guard them while one runs

**Rule:** The QualiLoop test project's gateway budgets are part of its baseline. The reset restores them after every batch: member budgets go back to warn-only, and the project budget to `QUALILOOP_PROJECT_BUDGET_USD`. While a batch runs, a guard puts the baseline back within 30 s whenever a test changes it.

**Trigger surface:** Running QualiLoop suites against the shared test project, above all a test that asks My Kortix to set, lower or change a spend limit ("monthly credit limit setup").

**Incident:** 2026-11-30, two batches on dev. Both times the agent set the limit the simulated person asked for, so the behavior was correct; only the test isolation was missing.
- First batch: a test turned the test user's $15/day warning into a $150/month block with $148 already spent.
- Second batch, 05:30: a test switched the workspace default model from GLM 5.3 Flash to Kimi K3.1 Pro. Every later conversation ran on it at about $1.80 each, and $42 went in 30 minutes until I restored GLM at 06:10. The reset now restores the default model too (`QUALILOOP_DEFAULT_MODEL`).
- Second batch: the same budget test cut the project budget from $300 to $200, then to $150 with $155 spent. That blocked every conversation in the project for about a minute until I restored it.

The reset restored no budgets, so a block would also have outlived the batch and voided the next one, as the $100 block did on 2026-11-29.

**Enforcement:**
- `reset.sh` "gateway budgets" step and its `left: member blocks` check, in `.agents/skills/qualiloop/scripts/reset.sh` (#13308).
- None yet for the project budget during a batch: the guard is a session-local loop, not a committed script. The enforcer to build is a budget-scope test project or a test that runs in its own workspace.
