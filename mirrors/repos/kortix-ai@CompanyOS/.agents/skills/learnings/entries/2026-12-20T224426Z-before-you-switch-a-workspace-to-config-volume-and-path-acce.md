---
recorded: 2026-12-20T22:44:26Z
incident_date: 2026-12-20
---
# Before you switch a workspace to config_volume and path_access, inventory every trigger, skill and AGENTS.md for repository-checkout dependencies and run each trigger lane once on a view-mode copy

**Rule:** Before you switch a workspace to view mode (`config_volume` and
`path_access` on, the workspace seeded), inventory everything its sessions run
for a dependency on a repository checkout, and run each trigger lane once on a
copy of the workspace in view mode:

- `/workspace` as a git checkout: `git -C /workspace …`, `cd /workspace && …`,
  a script path under `/workspace`;
- a non-config file in the config dir (`$CONFIG_DIR/scripts/…`): in view mode
  the config archive holds only config paths;
- `kortix files cat <repo path>` and `kortix files archive` of workspace
  content: in view mode a session reads workspace content from
  `/drives/project`, not from git;
- `kortix config pull` of a config with more than 1,000 files (an old CLI);
- a config write that changes another agent (a skill that a `skills: all`
  agent also holds): it becomes a held change for a person, not a save.

Grep the triggers' `run:` text, every skill and every `AGENTS.md` for those
patterns. Then read each lane's transcript and its exit codes. A trigger's
`run_status: succeeded` means only that the turn ended. A lane whose every
command exited 127 also reports `succeeded`.

**Trigger surface:** turning on `config_volume`, `path_access` or the GitHub
sync for an existing workspace; planning a company or customer cutover to view
mode; writing a trigger or skill that calls a script.

**Incident:** 2026-12-20, an internal workspace was switched to view mode.
Sessions then got 403 `session_repository_access_denied` on routes that read
only the config volume (the workspace detail, an agent's config, the default
agent, their own held change), `kortix agents ls` printed no rows with exit 0,
`kortix config pull` stopped at 1,000 files, and a config write to a skill
answered 403 `agent_boundary` at any level. Its scheduled trigger lanes called
scripts from the config dir and from a `/workspace` checkout. In view mode
neither exists, so every lane failed with "No such file or directory" (exit
127) for several hours while each run reported `succeeded`. The owner rolled
the workspace back. The route, CLI and boundary fixes are in the
`fix(config): keep view-mode sessions on the config volume routes` change; the
trigger dependency has no fix yet (an owner decision).

**Enforcement:** none yet. To build: a dry-run of the switch that lists each
trigger, skill and `AGENTS.md` line matching the patterns above, and runs each
trigger once on a view-mode copy, refusing the switch while a lane exits
non-zero. Until then, this entry is the check.
