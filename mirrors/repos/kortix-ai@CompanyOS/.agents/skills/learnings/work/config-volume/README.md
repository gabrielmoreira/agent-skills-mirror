---
title: Config Volume Plan — workspace config moves from git to a versioned Platinum volume
status: in progress (started 2026-12-02); P0 and P1 in flight
owner: Dimitrije; canonical branches `config-volume-p0` to `config-volume-p9`, one per phase
updated: 2026-12-24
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
- Turning `config_volume` on moves the whole workspace out of git in one step: the config to the config volume, every other file to `/Project`, the agents into their own files, the access, then the flag. A refusal leaves the flag off and the workspace as it was. See [Operator runbook](#operator-runbook-the-switch).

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

## Operator runbook: the switch

`--switch` is the whole switch. The parts (`config-volume-import.ts` with no option, and
`--project-folder`) are for a repair by hand: do not build a switch from them.

Run it from `apps/api`, against one environment at a time:

```sh
S="dotenvx run -f .env.<env> -- bun run src/scripts/config-volume-import.ts"
```

### One workspace

1. `$S --switch --dry-run <project id>`. It writes nothing. It names every refusal at once.
2. Fix what it refuses ([the codes](#refusals-and-what-to-do)), then run step 1 again until it says `would_switch`.
3. Read the counts on the line. `open_change_requests`, `running_sessions` and `github_sync` say who is
   affected ([what changes for people](#what-changes-for-people)). Tell the workspace's owner before step 4.
4. `$S --switch --out switch.jsonl <project id>`. It must say `switched`.
5. Check: run step 1 again, it says `already_switched`. Open the workspace: Files shows `/Project` with the
   files of the repository, and a new session answers.

The operator route (`PUT /v1/admin/api/projects/<id>/features`, `config_volume` to `true`) does the same for a small
workspace. Past its bounds it answers 413 and names the script.

### Many workspaces

1. Put the project ids in a file, one per line.
2. `$S --switch --dry-run --out dry.jsonl --file ids.txt`. The totals at the end count each state and code.
3. Take the refused ones out, or fix them. Start with a few small workspaces.
4. `$S --switch --out switch.jsonl --max-failures 3 --file ids.txt`. Two run at a time (`--concurrency`).
5. It stopped, or you stopped it: run the same command again with the same `--out` file. Finished workspaces are
   skipped, and a half-done one goes on. Use one `--out` file per environment.

A record holds paths, so keep it out of the repository, pull requests and chat. Standard output holds ids, states,
codes and counts only.

### One tree

`--switch --one-tree` ends on one tree (`config_one_tree`) in the same run. **One tree cannot be turned off**
(`one_tree_off_refused`). Without a reason to hurry, run `--switch`, let the workspace work for some days, then run
`--switch --one-tree`: it does only what is left.

It is two steps behind one plan: `/Project` first, then the move that is tested against every stop
(`../one-tree/README.md`). Nothing starts when either step would refuse. Going straight from git to one tree would
save one copy, but it would write files into a store that nothing guards until the flag is on, and it would need a
second way to carry access and to recover from a stop.

### A manifest in an old format

`kortix_version: 2`, `kortix_version: 1` and `kortix.toml` need no work by hand. Until the switch, every read converts
such a manifest in memory. The switch saves that conversion as one config volume version of its own, "Convert the
config to the current format", before the version that moves the agents into their own files. Both are in the
config history. Undo of the conversion works while the agents have not moved (`path_access` stored off). After that it
answers `config_conflict` and changes nothing: go back with [`--off`](#going-back).

The conversion rewrites the manifest as `kortix.yaml`, takes the settings out of the agent and command prompt files,
and deletes the files that `kortix.yaml` replaces.

- Before it writes, the switch compares the config that serves now with the converted one: agents, prompts, models,
  tools, skills, connectors, triggers, permissions, secrets and Apps. Any difference refuses.
- The line says `converted_from 2  converted 8`: the old format, and how many files change. The record has the paths:
  `converted.rewrites`, `converted.deletes`.
- `converted.dropped` in the record lists what the current format has no place for. It has no effect today either.
  Read it before the run: after it, only the history holds those lines. One case to look for: `sandbox.templates`
  in a `kortix_version: 2` YAML manifest. No reader sees those machines in the manifest today,
  also in git mode. When the workspace needs one, add it as an `environments` entry after the switch.
- A workspace that is on already with an old manifest is converted by the next `--switch` (`healed`).
- After `--off`, git holds the converted `kortix.yaml`, and git mode reads it.

### Symlinks

Files has no symlinks, so the switch copies none and names each in `left_out`. A link such as
`.claude/skills` -> `../.agents/skills` does not stop the switch when every file it leads to moves: no content is lost,
and Kortix reads skills at the paths the config names. A script that opens a file through the link must use the real path.
Any other link stops the switch, because its content would be missing: one that leads out of the repository, to nothing,
to itself, or to a folder with a file that does not move. `--accept-left-out` accepts those.
A config path that goes through a link is refused with `config_import_symlink_unsupported`.

### States

| State | Meaning |
|---|---|
| `would_switch`, `would_heal` | Dry run: the run would do it |
| `switched` | Done |
| `healed` | The flag was on, and files were missing or the manifest was in an old format. Both are repaired now |
| `already_switched` | Nothing to do |
| `refused` | Nothing changed. The code says why |
| `failed` | An error that is no refusal (storage, network, database). The flag stays off. Run it again |
| `config_switched` | `--one-tree` only: the first step is done and the workspace works on `/Project`. Run it again |

How a workspace could be on without its files: it was turned on before the switch copied them, or `path_access` was
turned on alone. `--switch` finds and heals it. So does any operator write that turns `config_volume` or `path_access`
on. Under `KORTIX_CONFIG_VOLUMES=on` a workspace with no config volume version still runs from git: run `--switch` on
it too.

### Refusals and what to do

| Code | What to do |
|---|---|
| `project_not_found` | Check the id and the environment |
| `config_volumes_off_here` | `KORTIX_CONFIG_VOLUMES=off` here: the kill switch. Nothing can switch |
| `config_import_no_manifest`, `config_import_no_repository`, `config_import_no_commits`, `agent_split_no_volume_head` | The default branch has no manifest or no commit at all, or there is no repository. Ask the owner to repair the workspace |
| `config_import_manifest_invalid`, `config_import_manifest_imports_unresolved`, `config_import_agents_invalid` | The manifest, a file it imports or an agent does not read. Fix it in git |
| `config_import_symlink_unsupported`, `config_import_path_rejected`, `config_path_invalid` | A config file that the config volume cannot hold, or config that reads a file outside the config. The answer names it. Change it in git |
| `config_import_content_conflict` | The config names a file of the workspace's own content (`memory/`, `apps/`). Move the file, or the reference |
| `config_import_…_too_large`, `config_path_check_too_large`, `project_folder_import_too_large` | Over the script's bounds. The files must get smaller, or leave the repository |
| `config_import_use_script`, `project_folder_import_use_script` | Only the route answers it: use `--switch` |
| `config_switch_files_left_out` | Files that Files cannot hold ([a symlink](#symlinks) whose content does not move, a refused path, too large). Change them in git, or `--accept-left-out`: git alone keeps them |
| `config_switch_manifest_invalid` | The manifest is in an old format and holds errors. The answer names each entry. Fix them in git |
| `config_switch_conversion_differs`, `config_switch_conversion_refused` | The conversion would change the named parts of the config, or cannot be saved. Stop, and ask an engineer |
| `config_switch_config_changed` | Somebody saved the config while the switch converted it. Run it again |
| `config_switch_folder_conflict` | `/Project` holds a file of a person at the path of a different repository file. Move or rename one of them |
| `config_switch_folder_changed`, `config_switch_git_moving` | Somebody wrote during the switch. Run it again at a quiet time |
| `config_switch_stops_syncing` | The named connector or trigger would not be read after the switch. Fix its entry in the manifest |
| `files_reserved_name_taken` | Files has a top-level folder with a name Kortix needs (`Agents`, `Skills`, `Config`). Rename it |
| `project_folder_taken`, `project_folder_collision` | A folder `Project` that Kortix did not make, or two files that become one path. Rename one |
| `project_folder_not_shareable` | The workspace's Files are on a volume that cannot be shared. Ask an engineer |
| `storage_limit_exceeded`, `file_too_large` | The plan's Files limit. Free space, or raise the plan |
| `agent_file_invalid`, `agent_split_manifest_invalid`, `agent_split_invalid` | The manifest does not read, or an agent's file declares another agent. The message names it. Fix it in git |
| `agent_split_legacy_manifest` | The agents were about to move while the manifest is in an old format. Run `--switch`: it converts the config first |
| `agent_name_not_file_stem` | An agent's name cannot be a file name. Rename the agent |
| `agent_split_path_taken` | A YAML file lies where an agent's or connector's own file goes. Move or import it |
| `agent_split_access_unexpressible` | An access row names an inactive account or a missing rule set. Fix it in the agent's settings |
| `agent_split_too_large` | The prompts together are too long for the manifest. Shorten the longest |
| `agent_split_head_moved`, `agent_split_access_moved`, `config_import_head_moved`, `config_import_busy`, `config_import_fetch_failed`, `project_folder_fetch_failed` | Something changed or git did not answer during the switch. Run it again |
| `agent_split_save_refused`, `agent_split_changes_agents`, `agent_split_changes_rules` | The switch would change what an agent may do, or its version is not accepted. Stop, and ask an engineer |
| `config_import_stale`, `project_folder_one_tree` | Only the parts answer these: use `--switch` |
| `config_import_verify_failed`, `project_folder_verify_failed` | A copy read back different. Run it again. Twice: ask an engineer |
| `one_tree_…` | `../one-tree/README.md`, "Operator procedure" |

A dry run cannot know what happens only while it writes: the codes that say "run it again", an error of storage, and
with `--one-tree` an access list of more than 5,000 rows.

### What changes for people

- **Running sessions.** Nothing in a box is deleted: `/workspace` keeps its clone and all unsaved work. The session can
  no longer fetch or push it (403 `git_needs_manage`). The refusal names `kortix config push` and Files, which save
  the work. For a large workspace, choose a time with few `running_sessions`.
  With one tree, a running session gets the workspace's files in `/workspace` within about a minute, without a restart. Its own
  files there stay. A session whose `/workspace` is a clone keeps the clone and gets no tree; its agent is told to use
  `kortix config pull <dir>`. A command that runs in `/drives/project` at the switch is ended.
- **Open change requests** of git branches cannot be merged as they are. Each one says so in its description, with what
  to do: ask an agent to make the change again, then close it. None is closed, and no branch is deleted.
- **Pushes to the repository.** GitHub sync is off after the switch. A push to the default branch through Kortix, a merge
  and a revert are refused with `default_branch_not_read`. Kortix cannot refuse a push that goes **straight to
  GitHub**: it stays in git, and the workspace does not see it. A team that works on GitHub must turn GitHub sync on
  (Settings › Git, or `kortix sync on`, by an account owner or admin) right after the switch. The sync then brings in what was pushed.
- **The git export** goes on: each saved config version becomes a commit, in a customer's own
  repository on the branch `kortix`. A file of `/Project` goes to git only with
  GitHub sync on, or when the flag goes off.
- **Access.** Who read a file of the repository reads it in `/Project`. Who could change the default branch
  (`project.file.write` and `project.gitops.push`) can write there.
- **Apps.** `path: apps/<name>` in the manifest stays. A deploy reads `/Project/Apps/<name>`.

### Going back

1. `$S --off --out off.jsonl <project id>`. The repository first gets every change made while the flag was on, config
   and `/Project` files alike. Then git serves the workspace, and change requests merge again.
2. `config_off_not_in_git`: the repository did not take a change (its rules, a secret in a file, a conflict, a paused
   export). The answer names the paths. The flag stays on. Fix them and run it again, or use `--leave-behind`: the changes stay
   in the config volume and in `/Project`, and the record names them.
   Files that the repository's `.gitignore` names do not stop it: they stay in `/Project`, and the record lists them
   as `ignored`.
3. On again later is a new `--switch`. Git is then the truth.

A workspace on one tree cannot go back. `KORTIX_CONFIG_VOLUMES=off` is for an emergency: every workspace runs from git
at once, as git is: what the export or the sync did not send yet is missing until the switch is back.

## Rollout watch

Before a wider rollout, prod runs a 72-hour watch with no error. [`watch.md`](watch.md) is the runbook for the agent that watches: the 11 `kortix-prod-euc1-config-watch-*` CloudWatch alarms (they notify nobody), the commands that read their state and history, the Logs Insights query behind each metric, and what "72 hours with no error" means.

## Related

- `concurrent-edits.md`: A5, concurrent edits by agents against GitHub, persons and each other: the matrix with the observed result per case, the tests, bugs B1 (two mounts lose a write) and B2 (a held request names no conflict after a 409), and the manual dev plan.
- `../volume-first/`: the earlier plan for the same goal. This plan keeps the goal. It differs in the store (one block config volume per workspace, written only by the API) and in the default (auto-merge on, one permission decides).
- `../change-request-auto-merge/`: the intent that P1 builds.
