# tally verification map

## Baseline preconditions

- A shell that sourced `world.sh`, with `bin/tally init` and `scripts/dev_seed.py` run: three demo entries, total `183.49`.
- `bin/tally config` passes the Doctor check in `SKILL.md`.

## Driving conventions

- Every journey starts from the baseline.
- Use `--json` output for assertions; the plain listing is for people.

## Proof and skip reporting

- CLI proof: the command, stdout, stderr, and exit code.
- A stored change: a second, read-only `bin/tally list --json`.
- An unreachable entry point: the attempted command and the unmet precondition.

## Features

- [Record a payment](./add-entry.md): `bin/tally add`, with and without a customer.
- [List entries](./list-entries.md): the plain and JSON listings and their total.
- [Email an invoice](./invoice.md): an invoice for an entry with a customer, in outbox mode.
