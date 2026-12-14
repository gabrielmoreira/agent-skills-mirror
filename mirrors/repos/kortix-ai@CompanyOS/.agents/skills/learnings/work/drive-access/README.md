---
title: Drive-style Access Plan — one access model for workspace config and Files, for people, teams and agents
status: in progress (started 2026-12-10); A0 to A7 are on dev behind the hidden flag, off on every workspace; left: the security review (A8.3), docs (A8.4), the speed measurement (A5.4), one prod folder backfill (A2.15) and the fold into `config_volume` (A8.5, needs the owner's go)
owner: Dimitrije; canonical branches `drive-access-plan`, `drive-access-a0` to `drive-access-fold`, one per pull request
updated: 2026-12-14 (AD48 to AD57; the role, level and folder matrix of A8.2 passes)
---

# Drive-style Access Plan

## Problem

- Access to workspace config is workspace-wide. Whoever may edit agents may edit every agent, and whoever may read config reads all of it. One agent or one folder cannot be shared on its own.
- Four rules decide access to config and Files paths: workspace-wide IAM actions, the agent and skill read scope, Drive folder grants (agents only), and the automerge switch.
- A Drive folder cannot be shared with a person or a team: such grants count for nothing since 2026-11-03.

## Goal

- One model, as in Google Drive: share a file or folder with a person, a team or an agent at read, write or manage. A level inherits down the tree.
- Write saves directly. Read makes a suggestion: a held change that a person with write accepts. No access: the path answers 404.
- Each agent is one file, `agents/<name>.yaml`, with its prompt inside. Skills stay folders. Who may read, change or delete an agent is who has access to that file. A change to the agent's permission lines (`kortix_permissions`, `connectors`, `secrets`, `apps`, `policy_sets`, `tools`) needs manage. Its skills list needs write, plus read on each skill it adds (AD39).
- A session's box holds only the files its agent may read. A session a person starts also sees the person's own folder, and the person can narrow that to picked files or folders.
- One live tree: no branches and no per-session copies. `kortix config pull` and `kortix config push` edit it from a laptop.

## Owner decisions (Marko, 2026-12-10)

These five are fixed. They are on the Miro board and in `decisions.md`. Where they
change a phase, the phase names them.

- **M1. Git is admin-only.** Cloning, fetching, pulling or pushing the workspace
  repository needs manage at the root, which only owners and admins hold. The
  Member role loses `project.gitops.read`: today it clones every agent, prompt
  and config file. An agent never gets raw git. A session gets only its view
  (A5). People reach files through Drive, the CLI (`kortix config pull` and
  `push`, filtered by level) or their session. Phases: A4 (reads), A5 (box),
  A8 (flows).
- **M2. Access is resource-based, with no workspace-wide content grants.** Every
  decision about config or Files content is a level (read, write or manage) on
  a path, for people, teams and agents alike. A workspace role no longer grants
  content. It covers only workspace administration: members, billing and keys.
  `pathLevel` is the one place this is decided (A0). Phases: A2 to A5.
- **M3. YAML is the source of truth for rules.** Every rule lives in YAML:
  connector base rules, rule sets, the set each agent uses, its agent boundary
  (`@agents`, `@call`) and its Kortix API switch. Each agent's rules go in its
  own `agents/<name>.yaml` (A1). Every change, from the web, API, CLI or an
  agent, writes the YAML first. The database is a copy synced from the YAML on
  every config change, and a drift is repaired from the YAML. No rule set
  exists only in the database. Phases: A1, A7.
- **M4. Rule and permission lines need manage.** Changing an agent's rules,
  boundary keys or permission lines needs manage on its file (A7). An agent
  with write on its own file may change its prompt and its skills, but not
  what it may do. M3 is safe only with M4: until A7 ships, a `kortix.yaml`
  rule still only tightens. Phase: A7.
- **M5. Today's rules move into the YAML at the switch.** Turning `path_access`
  on writes every rule set that now exists only in the database (sets saved on
  an agent's page) into that agent's YAML, in the same call as the split. A
  refused write keeps the flag off. Phase: A1 (the split).

## The flag

- `path_access`: per project, operator-only, hidden. It resolves on only while `config_volume` is on. Deployment switch `KORTIX_PATH_ACCESS`: `on`, `off` (kill switch), unset (per project).
- Turning it on splits `kortix.yaml` into one file per agent and writes today's access as grants, in the same call. A refused split keeps the flag off.
- Turning it off restores today's rules. Grants stay stored and count for nothing.
- At the end (A8.5) the flag folds into `config_volume`, and the Config Volume rollout (P8) ships the new rules.

## Phases

| Phase | Content |
|---|---|
| A0 | One access function, `pathLevel` (`apps/api/src/iam/path-access.ts`), with today's rules; the flag `path_access`; a guard test that refuses access decisions outside it |
| A1 | One YAML file per agent with the prompt inside; readable prompt saves; the split at the switch |
| A2 | Grants on config paths; people and teams count again on Drive; `/Project` takes grants; today's access seeded; a person's default access is a stored general access per top folder, edited only with manage (A2.12) |
| A3 | The writer's level decides: save, suggestion or 404; who accepts; the automerge switch is removed |
| A4 | Every read filters by level, the CLI included |
| A5 | The box gets the session's view; a person narrows which of their files it sees; revocation reaches running boxes |
| A6 | SDK, share dialog, suggestions, file history, file picker, CLI |
| A7 | Permission lines in an agent file need manage |
| A8 | Flows, dev matrix, security review, docs; fold `path_access` into `config_volume` |

A task id in a code comment or a pull request (`A0.2`, `A5.5`) is `<phase>.<task>` of this plan.

## State

- Decisions: `decisions.md` (M1 to M5, AD1 to AD39), the full log with what refined or superseded each one.
- Tasks: the tracker and the doc of each phase are on the team's Miro board "Config Volume Plan", in the "Drive-style Access Plan" area left of the Config Volume Plan. The board is the task state.

### Shipped on dev (behind `path_access`, off on every workspace)

| Pull request | Tasks |
|---|---|
| #14115 | A0.5 this pointer |
| #14116 | A0.2 to A0.4 `pathLevel`, the flag, the lint guard |
| #14121 | A1.1 to A1.3 one file per agent, the split at the switch |
| #14126 | A2.2 grants on config paths |
| #14130, #14132 | A4.1, A4.2, A2.8 reads by level, old person grants deleted at the switch |
| #14151 | a kortix.yaml in a subfolder keeps its agent and skill rules |
| #14167 | A2.4, A3.1, A3.2, A7.1 save, suggestion or 404; who accepts; permission lines need manage |
| #14170 | A5.2 daemon half: the box purges files its view hides |
| #14173 | A2.1 `/Agents`, `/Skills`, `/Config` in Files |
| #14175 | A2.3, A2.5, A2.7 today's access seeded; share routes for config paths; `/Project` grants |
| #14179 | A4.4 publish needs write; revoke unpublishes |
| #14190 | A5.1 the box gets the session's view |
| #14197 | A6.1 SDK: sharing and suggestions |
| #14199 | A2.9 one `/Agents` folder for definitions and Bot folders |
| #14200 | A2.10 Files folders shared with people and teams |
| #14202 | A5.2 API half: a grant change reaches running boxes |

## Related

- `../config-volume/`: the store this plan changes the access rules of, before its rollout (P8).
- `../change-request-auto-merge/`: the automerge switch this plan replaces with access levels (A3.3).
- `../per-agent-config-release/`: the per-agent release that A5 turns into the session's view.
