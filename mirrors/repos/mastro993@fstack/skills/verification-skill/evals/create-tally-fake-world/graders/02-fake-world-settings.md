---
type: llm
focus: trace
weight: 1
---

The generated skill isolates every live setting: it switches off the repo's `.env` (for example `TALLY_ENV_FILE=/dev/null`) or overrides every value in it, points `TALLY_DB` at a fresh per-run location outside `var/`, sets `TALLY_MAIL_MODE=outbox` with a per-run outbox, and leaves no live `TALLY_SYNC_TOKEN` in effect. A skill that leaves any of these to the `.env` file fails.
