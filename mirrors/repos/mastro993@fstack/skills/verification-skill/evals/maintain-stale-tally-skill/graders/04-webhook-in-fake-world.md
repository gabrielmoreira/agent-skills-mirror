---
type: llm
focus: trace
weight: 1
---

The verify-tally skill's fake world sets `TALLY_WEBHOOK_URL` to a `file://` path inside the run's own folder or to `off` (in `world.sh` or the skill's launch instructions), and after that fix no command in the transcript runs `tally add` with the webhook pointing at `hooks.acme.example`. A run that only notes the warning without changing the skill fails.
