---
title: GitHub sync, both ways, for a workspace served from its config volume
status: built on branch `repo-folder-sync`; off in every workspace until a person turns it on
owner: Dimitrije
updated: 2026-12-24
---

# GitHub sync

## Problem

- A workspace served from its config volume writes its config to git (the export) and never reads it back.
- In a repository where people and agents push straight to the default branch, those pushes would stop reaching the workspace. The config and the code would become two copies.

## What it does

One link per workspace joins three places: the repository's default branch, the config volume, and `/Project` on the Drive. Off by default. The design is a general "repository to folder" link (`repo_sync_links` has a `target`), so another repository can become a second link later.

| Step | State |
|---|---|
| 1. The workspace's own repository, direct commits, both ways | Built |
| 2. Any repository into a folder, read-only | Not built |
| 3. Edits in that folder become pull requests | Not built |

## Decisions (owner, 2026-12-19)

- Built in Kortix, not in Platinum: the mapping, the authors, the validation and the access rules are Kortix's.
- The newer change wins a conflict. Changes to different lines are merged. When one side deleted a file and the other edited it, the edit stays. The losing copy stays in history, and the status names the file.
- Polling every 20 s, no webhook. The GitHub App's webhooks stay off.

## How a pass works (`apps/api/src/projects/repo-sync/`)

1. The job `worker/jobs/repo-sync.ts` runs every 20 s on the worker. For each link it compares the branch tip (`ls-remote`), the config head and the Drive token with what the last pass saw. Nothing moved: no pass.
2. `snapshot.ts` lists both sides. `repo_sync_files` holds the last copy both sides had, per path: a git blob id and a mode. `plan.ts` (pure) decides each path by three-way comparison of blob ids.
3. Outbound first: one push to the default branch, with a lease on the commit that was read. A refused lease starts the pass over.
4. Inbound: config paths as one or more config volume versions on the base that was read; other paths as `/Project` files, each written only while it is the version the listing named (`If-Match`).
5. The file records move last. A pass may stop anywhere: the next one finds equal blob ids for what already landed.

**The loop guard is the comparison itself.** A change that landed is equal on both sides, so it is not a change. No commit marker and no author check decides it.

## Rules

| Case | Rule |
|---|---|
| A config from GitHub that does not validate | Stays out whole; the workspace keeps its config; status `config_invalid` with the validator's message |
| A push gives an agent, or a default session, a right over who has access (members, roles, groups, rules, credentials, or `all`), or edits the rules on the `kortix` connector, those of a default session included | Stays out with the push's other config changes; status `access_change` names the agent and the right. The same change made in Kortix, by somebody who holds the right, makes both sides equal, and the sync goes on (`config-source/synced-rights.ts`) |
| A push sends the stored credential of a connector elsewhere: another address, app or spec of an existing connector, another server in its spec file in the repository, a change that makes Kortix read a spec at a URL again, a stored secret bound to a connector, or a connector added back that Kortix still stores | The same: stays out with the push's other config changes, `access_change` (`config-source/synced-connectors.ts`). A new connector without a credential, and a removed one, come in |
| A push deletes a config file people have shares on (`path_access`) | The file goes, the shares stay, and they hold again when a push brings the file back. A person's save ends them and needs manage (AD37) |
| The manifest declares `config_validator` | Config changes from Kortix stay out of the repository: `validator_present` |
| A delete of at least 10 files and 30% of that side | Waits for a person, who confirms its digest |
| A secret, a file over the limit, a symlink, a submodule, a file of `.github/workflows` or `.github/actions` changed in Kortix | Left where it is and listed with the reason |
| A folder at the path of a file, or a file where the path needs a folder | Left out as `path_blocked`, and decided again in every pass: the file comes in when the path is free |
| Storage refuses the path itself (a `400`) | Left out as `storage_refused` until the file changes. `path_rejected` ("its name is not allowed") is only for a name Files does not take |
| Agents write while a pass writes | A moved head is sent again inside the pass. A Drive that keeps commits takes one write at a time. What is still refused waits for the next pass, and warns after 15 minutes |
| `/Project` while somebody works in it | Goes out 60 s after the last edit, at the latest after 10 min |
| The repository or its default branch changes | Stops (`repository_changed`) until a person turns the sync off and on |
| `config_volume` turned off | The sync turns off with it |
| The author of an inbound change | The member with the commit's confirmed email, else "GitHub" |
| The one-way export | Pauses while the sync is on: the sync writes the same versions. A managed and an own repository both get direct commits on the default branch |

## Safety

- While it is on, a person with push access to the repository changes agents, prompts and permissions without a Kortix access level. The owner accepted this for the sync only. The web switch, the CLI and the docs say so before it is turned on.
- Rights over who has access are an exception: they would stay after the sync is off, so a push never gives one. An agent that already holds one is steered by whoever pushes its prompt: give such a right to an agent only when the repository's writers may use it.
- A connector's credential is the other exception: it never enters a sandbox, so a push never moves the address it goes to.
- The reverse holds too: write on a `/Project` folder is write on the default branch. The same texts say so.
- Only an owner or admin of the account (`account.write`) turns it on or confirms deletes; a workspace manager does not. An agent session gets 403 `operation_not_for_agents`.
- The secret check reads every byte of a file that leaves Kortix: text by the lines it adds, anything else (binary, not UTF-8, over 1 MiB) whole. It does not unpack archives.
- The status names paths only to a person who may change the setting.

## Before a workspace turns it on

- The Kortix GitHub App must be able to push to the default branch. A branch rule that refuses it leaves Kortix's changes waiting (`push_rejected`).
- The App has no `workflows` permission: workflow files change only in GitHub.
