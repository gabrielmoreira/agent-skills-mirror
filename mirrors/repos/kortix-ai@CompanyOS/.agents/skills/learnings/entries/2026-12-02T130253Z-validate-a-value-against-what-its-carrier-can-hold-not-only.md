---
recorded: 2026-12-02T13:02:53Z
incident_date: 2026-12-02
---
# Validate a value against what its carrier can hold, not only its type: an env var cannot hold a NUL byte or more than 128 KiB

**Rule:** A value that reaches a process environment must pass `secretValueWriteRefusal` at write and `withholdUndeliverableEnv` at delivery (`@kortix/api-contract/secret-env-value`). No NUL byte, at most 128 KiB per `NAME=VALUE\0` (64 KiB at write), at most 1 MiB for all secrets together. Withhold one bad value and deliver the rest; never fail the whole env. Errors name the variable and the size, never the value.

**Trigger surface:** Adding any path that stores a value which later becomes an env var, a header, or an `execve` argument: a new secret writer, a new delivery strategy, a new env carrier in kortixd.

**Incident:** 2026-12-02, dev, CLI v0.16.10-dev. An agent's edge-case run stored a secret with a NUL byte, then 256 KiB and 1 MiB secrets. `kortixd` copied each into its own `process.env`. Every spawn in the workspace's sandboxes then failed: Bun refused the env and printed the value, then `E2BIG` from `posix_spawn`. No shell, tool call or new session worked, and the fix (`kortix secrets unset`) could not run from inside. A 1 MiB boot env also meets Platinum's `400 env_var_too_large`. Fixed in #13459: write refusal, per-value withholding at delivery (API and kortixd), `value_issue` in `kortix secrets ls`. A first version counted withheld legacy values against the budget and refused every later write; the local stack caught it.

**Enforcement:** `packages/api-contract/src/__tests__/secret-env-value.test.ts`, `apps/api/src/projects/lib/secret-env-budget.test.ts`, `apps/api/src/projects/lib/secret-write-input.test.ts` (NUL), and `apps/kortix-sandbox-agent-server/src/__tests__/project-env.test.ts`, which spawns `/bin/sh` after a poison push and fails without the fix.
