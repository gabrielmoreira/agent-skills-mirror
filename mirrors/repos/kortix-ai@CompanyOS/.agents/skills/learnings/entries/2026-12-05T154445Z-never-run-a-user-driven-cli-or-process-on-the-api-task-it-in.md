---
recorded: 2026-12-05T15:44:45Z
incident_date: 2026-12-05
---
# Never run a user-driven CLI or process on the API task: it inherits the task's files and every server secret

**Rule:** Never start a process on the API task whose arguments a caller chooses. A child
runs as the API's own user and can read what the API can read, including its environment
(`KORTIX_ENV_JSON`, every server secret). A denylist of commands is not a boundary.
Run user-driven commands only inside the caller's own session sandbox (`run_command`).

**Trigger surface:** Adding an MCP tool, route or job that calls `Bun.spawn`, `execFile`
or `spawn` with request data, or that runs the `kortix` CLI on the server.

**Incident:** 2026-12-05, found in the CASA evidence review. Past use is unknown: the logs
do not record MCP tool names. The hosted MCP `kortix` tool (since 2026-09-29) ran
the CLI on the API task; its denylist missed commands that read local files, so a
signed-in user could reach files of the API task. An
AWS WAF rule blocked the tool on prod, staging and dev the same day; this PR removes it.

**Enforcement:** Flow `MCP-6` fails when `tools/list` lists `kortix` or `tools/call kortix`
runs. None yet for the general rule: build a tripwire that lists every process-spawn call
site in `apps/api/src` and fails on a new one.
