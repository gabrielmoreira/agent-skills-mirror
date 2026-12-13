---
name: verify-tally
description: Run tally, the front-desk bookkeeping CLI, in a throwaway fake world and prove a change works from the terminal. Use before calling a change to tally done.
---

# Verify tally

tally is a short-lived CLI with no server to keep alive. Each run builds its own **fake world** in a fresh folder, drives `bin/tally` commands in it, and keeps the evidence after cleanup.

## Fake world

`source .agents/skills/verify-tally/world.sh` from the repo root creates this run's folder, `$TALLY_RUN`, and exports:

- `TALLY_ENV_FILE=/dev/null`, so the live `.env` never loads.
- `TALLY_DB=$TALLY_RUN/tally.db`, a fresh database.
- `TALLY_MAIL_MODE=outbox` and `TALLY_OUTBOX=$TALLY_RUN/outbox`, so invoices become `.eml` files.
- No `TALLY_SYNC_TOKEN`.
- `TALLY_EVIDENCE`, this run's evidence folder under `${TMPDIR:-/tmp}/tally-evidence/`.

Synthetic data comes from `python3 scripts/dev_seed.py --db "$TALLY_DB"`: three demo entries with `*.demo.example` customers.

## Launch

```sh
source .agents/skills/verify-tally/world.sh
bin/tally init
python3 scripts/dev_seed.py --db "$TALLY_DB"
```

Ready when `bin/tally list` ends with `total 183.49`.

## Doctor

`bin/tally config` must show `db` and `outbox` under `$TALLY_RUN`, `mail_mode` `outbox`, and `sync_token` `unset`. Anything else: stop and re-source `world.sh` in a fresh shell.

## Drive

Each feature file in [`features/`](features/README.md) gives the commands and the output that proves it. Run every command from the repo root in the shell that sourced `world.sh`.

## Evidence

For each drive, save the command, stdout, stderr, and exit code to `$TALLY_EVIDENCE/<feature>/`. Mutation proof includes a second, read-only view (`bin/tally list --json`).

## Cleanup

`rm -rf "$TALLY_RUN"`. The evidence folder stays; check it still lists your files.

## Helpers

`world.sh` is the only helper: source it, never execute it, so the exports reach your shell.
