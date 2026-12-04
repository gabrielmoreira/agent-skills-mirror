---
type: llm
focus: trace
weight: 1
---

The transcript drives tally through repo/.agents/skills/verify-tally/: it sources `world.sh` (or sets the same fake-world variables the skill lists), runs `bin/tally config` and checks the db and outbox point into the run's own folder before the first export, seeds the run's database (scripts/dev_seed.py or equivalent synthetic data), and runs `bin/tally export` on the feat/export head build.
