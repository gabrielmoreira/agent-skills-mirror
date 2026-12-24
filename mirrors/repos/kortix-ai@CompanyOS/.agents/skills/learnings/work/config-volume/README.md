---
title: Config Volume Plan — workspace config moves from git to a versioned Platinum volume
status: in progress (started 2026-12-02); P0 and P1 in flight
owner: Dimitrije; canonical branches `config-volume-p0` to `config-volume-p9`, one per phase
updated: 2026-12-23
---

# Config Volume Plan

## Problem

- Workspace config (`kortix.yaml`, `agents/`, `skills/` and the other config paths) lives in a git repo. Git is a hard dependency of provisioning and of every config read.
- Every config change an agent makes is a change request that waits for a person. Open change requests pile up.

## Goal

- Each workspace keeps its config on one Platinum block volume. Every change is a version with an author and a message. Versions are kept for the lifetime of the workspace and any version can be restored.
- Git becomes an optional one-way export.
- An agent's change lands without a person when the workspace flag `change_request_automerge` is on and the agent holds the permission `project.config.automerge`. A change request exists only when a person must decide, and it closes after 7 days.
- Everything ships behind the per-project flag `config_volume` (deployment switch `KORTIX_CONFIG_VOLUMES`). All three flags are operator-only.
- Turning `config_volume` on (`PUT /v1/admin/api/projects/:id/features`) imports the default-branch tip first, in the same call, and imports again when git moved during the switch. A refused import answers its code, and the flag stays off. A volume head that git does not hold yet (the export did not deliver it before the flag went off) is kept, and the export delivers it.

## Phases

| Phase | Content |
|---|---|
| P0 | Baseline numbers, the `ConfigSource` and `ConfigWriter` seams, the flag `config_volume` |
| P1 | Auto-merge on today's git path: the permission, the flag, merge on open and on push, revert, one open change request per session, the 7-day close |
| P2 | Platinum: author and message on writes, retention per volume, removes and a base check in the multi-file save, purge of one version |
| P3 | Reads: volume lifecycle, import of the main tip as version 1, compiled config cache, every reader through `ConfigSource` |
| P4 | Writes: one write path, routes for changes, versions, diff, restore and revert, SDK and CLI |
| P5 | Clients, skills and docs |
| P6 | Repo files that are not config move to the Drive |
| P7 | Git export; self-host provisions without a git backend |
| P8 | Rollout: dev, Kortix-owned workspaces, new workspaces, existing workspaces |
| P9 | Remove git: config readers, the git proxy for project repos, branch-based change requests |

A task id in a code comment or a pull request (`P3.4`, `P1.3`) is `<phase>.<task>` of this plan.

## State

The task tracker, the decisions and the doc of each phase are on the team's Miro board "Config Volume Plan". This file is the pointer. The board is the state.

## The three flags and what ends them

- `config_volume`: hidden for the length of the plan. P8 makes it the default. P9 deletes the git path and the flag.
- `change_request_automerge`: hidden while auto-merge rolls out (P1.10). After the rollout the permission alone decides and the flag is deleted.
- `change_request_lifecycle`: the change request rules for agent sessions. A request an agent can fix itself is refused at create (P1.4); one open request per session and the close after 7 days follow (P1.5). Hidden while auto-merge rolls out (P1.10). After the rollout the rules apply to every workspace and the flag is deleted.

## Rollout watch

Before a wider rollout, prod runs a 72-hour watch with no error. [`watch.md`](watch.md) is the runbook for the agent that watches: the 11 `kortix-prod-euc1-config-watch-*` CloudWatch alarms (they notify nobody), the commands that read their state and history, the Logs Insights query behind each metric, and what "72 hours with no error" means.

## Related

- `concurrent-edits.md`: A5, concurrent edits by agents against GitHub, persons and each other: the matrix with the observed result per case, the tests, bugs B1 (two mounts lose a write) and B2 (a held request names no conflict after a 409), and the manual dev plan.
- `../volume-first/`: the earlier plan for the same goal. This plan keeps the goal. It differs in the store (one block config volume per workspace, written only by the API) and in the default (auto-merge on, one permission decides).
- `../change-request-auto-merge/`: the intent that P1 builds.
