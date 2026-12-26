---
title: One tree — the workspace repository is one tree on the config volume, Google Drive style, no /Project
status: in progress (started 2026-12-23); P0 measured, P1, P3, P5, P6 and the API half of P7 built behind `config_one_tree` (off everywhere)
owner: Dimitrije; canonical branch `one-tree-config`
updated: 2026-12-23
---

# One tree

## Problem

- On the config volume, the workspace repository is split in two: config paths on the
  config volume (`/Config`), every other path copied to a Drive folder (`/Project`;
  Config Volume Plan P6.1). People do not understand what `/Project` is for.
- `/Project` reaches a session as a mount. A mount shows a whole folder, so an agent's
  access to repository files outside config is per folder, never per file. Platinum has
  no single-file or filtered mounts (drive-access AD23) and a box has at most 8 mounts
  (AD25).
- With `path_access` off, nobody can share `/Project`, and the Member role has no
  `project.file.read`, so members see nothing in it.

## Decisions (owner, 2026-12-23)

- **One tree.** Every file of the repository lives on the config volume at its
  repository path, as in git. There is no `/Project`.
- **Access as Google Drive.** Share a file or a folder with a person, a team or an agent
  at Can view, Can edit or Can manage. Access inherits down the tree and only adds. No
  deny rule. This is the model config already has (`pathLevel`, drive-access plan); it
  now covers every file.
- **Memory, for now,** stays a mounted Drive folder, moved from `/Project/Memory` to
  `/Memory`. Later it may join the tree, once a memory-only change reloads no session
  and agents may save memory without review.
- **Behind one flag,** `config_one_tree` (operator only, hidden, requires
  `path_access`, which requires `config_volume`). Off, nothing changes.

## P0: measured (prod, the internal company workspace, 2026-12-23)

| | Files | Raw | gzip |
|---|---|---|---|
| Config paths | 1,169 | ~16 MB | 6.5 MiB |
| `/Project` | 6,835 | 58 MB (90 % text) | ~10–14 MiB (estimate) |
| `/Project/Memory` | 20 | 0.4 MB | |

- `kortix config pull` of the 1,169 config files took 5 min 4 s (paced reads).
- A release is verified file by file at boot: 812 ms at 1,303 files (2026-10-30), so a
  full tree (~8,000 files) in the release would add seconds to every boot and a reload
  to every app edit.

Consequence: **repository files enter the volume, but not the config release.** The
release keeps the runtime's config paths only. The other files reach a session by a
separate path (P2).

## Design

### Path classes (`config-source/config-paths.ts`)

Today a path is config (`manifest`, `convention`, `reference`, `closure`), content
(`memory/`, `apps/<slug>/`), or neither (goes to `/Project`). With `config_one_tree`:

- `memory/…` is the only content (it moves to `/Memory`, P3).
- Every other path is on the volume. A path with no config class gets the class
  `tree`: stored, versioned, shared and synced like config, but no config reader reads
  it and the release does not ship it.
- `isRuntimeConfigPath` (the four old classes) decides what the release and the
  compiled config read. `isConfigPath` (any class) decides what the volume holds.

### P2: how a session gets the tree

- The runtime still loads config from the release (`/opt/kortix/config/<release_id>`).
- New: the daemon keeps a **writable copy** of the session's view at `/workspace`:
  every file of the tree its agent may read (per file, `pathLevel`), config included.
  - Boot: one archive of the view at the release's version (API route, cached in the
    store by view key and version), unpacked in the background; session readiness does
    not wait for it.
  - Turn start: when the head moved, the daemon applies the changes in its view to every
    file it has not changed itself.
  - Saving is explicit: `kortix config push -m "…"` with no folder sends the files
    changed since the baseline as one version through `POST /config/changes`. Nothing
    is saved by itself, because an automatic save would publish scratch files and
    half-finished edits. A turn that ends with changes the agent was not told of gets
    one hidden note with their count and the command.
  - 409 `config_conflict`: the workspace's copy is written and the agent's is kept as
    `<path>.mine`. 202 held: exit 3, and the edits stay unsaved in the box.
  - Never saved: paths `.gitignore` ignores, `node_modules/`, `.git/`, `memory/`.
  - One push is one version. Past the bounds of one change (500 paths, 25 MiB) it is
    refused and names the folders; `--only <path>` splits. The CLI does not split by
    itself: an agent file saved without its skill is a broken config that runs.
- A change carries a file's text or its bytes (`content_base64`) and its mode. A
  `.yaml`, `.json`, `.toml` or `.md` file must be UTF-8.
- Memory: `/Memory` mounted and bound at `/workspace/memory`, as today.

- Code: `packages/shared/src/workspace-tree*.ts` (format, plan, sync; the daemon and the
  CLI run the same), `config-releases/session-tree*.ts` (the routes `config-tree` and
  `config-tree/archive`), kortixd `services/workspace-tree/`, CLI
  `commands/config-tree.ts`.
- Bounds of a session's tree: 20,000 files, 150 MiB raw, 100 MiB packed. Past them the
  route answers 413 `config_tree_too_large` and the box gets no tree.
- A session whose `/workspace` already holds a clone gets no tree. Its prompt says so, and
  names `kortix config pull <dir>` and `kortix config push <dir>`.
- A file a session already has at a tree path (other bytes, a symlink, a folder where the
  tree has a file) stays as it is. The prompt names the first 10.

A session that runs while its workspace moves follows it, with no restart and no new poll:

1. The answer of `POST …/config-release` carries `one_tree: true` while the flag is on. The
   box asks at boot, when the API tells it (`notifyConfigViewChanged`), and on its 60 s
   tick. `followConfigFlags` (kortixd `lib/config/feature-flags.ts`) writes the three
   config flags into the daemon's own env from each answer. The same path takes a running
   session from git to the config volume, and back.
2. The tree starts late. The prompt note, the release notice, the unsaved-changes note and
   the bind of `/workspace/memory` follow it.
3. Order on the flag write: `bringOneTreeToRunningSessions` tells the running boxes first
   and waits at most 30 s (200 boxes, 16 at a time); a box answers when its tree landed, or
   after 20 s. Then the mount pass takes `/drives/project` away. A box past a bound gets
   its tree on its own tick.
4. A box asleep at the move has lost its mounts at the stop. It gets the tree when the wake
   asks it to converge, or on its tick.
5. A command that runs in `/drives/project` at that moment is ended (exit 143). The empty
   mount folder is removed, so the next `cd` there says "No such file or directory".

### Who may save app source

An agent's save that may configure another agent waits for a person. App source
(`apps/<slug>/…`) names no agent, so it saves with write access alone, while nothing in
the config runs or reads it. It waits for a person when:

- the config or a sandbox template made in the dashboard sets any command a box runs:
  `agents.*.run`, `setup`, an `entrypoint`, `sandbox.on_boot`, `config_validator`
  (`BOX_COMMAND_KEYS` in `config-paths.ts`; a test fails when the manifest schema gains
  one). The text of a command does not say which files it opens, so any command counts,
  for every app file. An App's own commands (`apps.*`) run on the App's machine and do
  not count;
- the manifest or a template's Dockerfile names it;
- a file the config names reads it in turn: a Postman index, an eval job, the imports of
  a tool or an extension (`nestedReadsOf`).

Every other path outside the config folders (`scripts/`, documents) still waits: a skill
or a tool can ship it. No check sees code that opens an app file by a path it computes (a
tool module, a script an image holds) or a prompt that tells an agent to run one.

### What the box records

`.kortix/tree/state.json` holds, per file, the sha256, size, time and the workspace's
mode. Bytes and mode are decided apart: `chmod` is an edit, and it stays when new bytes
come in. An entry of an older build has no mode; its file then follows the workspace. The
agent can write this file, so a path in it that is no tree file is dropped on read.
`pending` and `removing` name what a sync is about to write and remove: after a sync that
died, neither counts as an edit. Two gaps stay, both a few system calls wide: an edit
between the last check of a file and its rename or unlink, and a third process that takes
the lock while a second one puts it back.

### P4: Apps

`kortix apps source`, `stage` and `deploy` use `/workspace/apps/<slug>`; `stage` makes no
copy. A deploy records `source_ref: tree:<path>@<version>`. `source_ref` is opaque to the
API, so older `drive:` values stay readable. A deploy over a newer live version is
refused without `--force`; one with unsaved edits warns.

Agents learn all of this from the managed skill `kortix-workspace-files`, which only a
box with the flag has. The other skills point to it and describe no flagged behavior.

### P1 rules worth knowing

- The import leaves a `tree` file in git, and names it in `skipped`, when the volume
  cannot hold it: over 5 MiB, a symlink that leads to no file, a refused path. A file a
  config reader reads still refuses the import.
- The export takes up to 20,000 files a version with one tree (5,000 without). The
  100 MB cap stays.
- The one-way export neither writes nor deletes `.github/workflows/` and
  `.github/actions/` with one tree: those stay as the repository has them.
- A change request that changes app source a tool or an extension imports configures
  every agent, as any other module does.

### The switch (P5, built)

Turning `config_one_tree` on moves the workspace first, on every path that writes the
flag (`feature-flags/write.ts` → `projects/one-tree/move.ts`). A refusal leaves the flag
off and every file and row as it was.

| From | To |
|---|---|
| `/Project/Memory/…` | `/Memory/…` in Files |
| `/Project/Apps/<x>/…` | `apps/<x>/…` on the config volume (`/Config/apps/<x>/…` in Files) |
| `/Project/<path>` | `<path>` on the config volume |

- **Nothing is deleted.** `/Project` stays in storage with its rows: hidden, unmounted,
  404. No cleanup is built.
- **One version.** The files are saved as one version. A file edited or deleted in
  `/Project` during the copy is caught before the flag is written, and once more after. A
  late delete removes the file at its new place only while that still holds the copy.
- **A switch that stops is finished or undone.** `kortix.one_tree_switches` holds one row
  per unfinished switch, written before the first file is copied, with a lease its
  process renews. The row names every write to storage, by content, before the write is
  made. When the lease runs out, the job `one-tree-switch` (each minute), or the next
  switch, goes on from `phase`:
  - `switching` (not decided): it moves the row to `undoing`.
  - `undoing` (the flag can no longer be stored): it takes back the files the switch added,
    and only those nobody changed since. Other saves stay.
  - `settling` (stored in the same transaction as the flag): it brings the late edits and
    deletes over. Nothing takes such a switch back, also when the reply of the
    transaction was lost.
  - `switching` ends in `undoing` or `settling` by one compare-and-set on the row, so never
    in both.
  - A failed attempt is logged and tried again after 1, 2, 4 … 60 minutes.
- **The repository waits.** While a switch is not decided, GitHub sync and the git export
  skip the workspace. The export never sends the version of a switch that was taken back,
  nor its removal, also after a later switch succeeded. The path index says which versions
  those are, because storage keeps no author and no message.
- **Rollout.** Nobody turns `config_one_tree` on in an environment until every API and
  worker process there runs this code: an older process does not know `undoing`.
- **Collisions.** Two files on one path move when their bytes are the same. Different
  bytes refuse.
- **Access.** `one-tree/access.ts` computes each audience's level per file before and
  after, narrows the rows that would lift a moved file, adds rows where one has less, and
  refuses when a level would grow.
- **GitHub sync.** The sync records change in the switch's transaction, so the next pass
  sees no delete and no new file.

#### Where a switch can stop

| The process stops, or a reply is lost | The workspace then | Test (`apps/api/src/__tests__/integration-one-tree-…`) |
|---|---|---|
| Between the plan and the row | As before | `overlap` |
| At any write of the memory copy or of the version | Flag off; some copies in `/Memory`, perhaps a version. Row `switching`, then all of it is taken back | `stops-switch-before`, `stops-switch-after` |
| Storage does not say whether the version landed | The same; the job looks once more | `interrupted` |
| The transaction's reply | Flag on, row `settling`; the switch goes on and answers as done | `commit-reply` |
| At any write of the undo | Flag off, row `undoing`; the next run ends it | `stops-undo-before`, `stops-undo-after`, `undone-export` |
| Between the flag and the end of the settle, at any write | Flag on, row `settling`; a late edit, and a second one, still comes over | `stops-settle-before`, `stops-settle-after`, `commit-reply` |
| Another process takes over after the lease ran out | The first one stops at its next step and changes nothing more | `overlap` |

A person's file wins at each of these points: what is not as the row names it stays.

#### Operator procedure

From `apps/api`, `src/scripts/config-volume-import.ts`, one environment at a time:

1. `--switch --one-tree --dry-run`: counts, sizes, and every refusal at once, for a workspace that
   git still serves and for one that has `/Project`.
2. `--switch --one-tree`. Files that cannot move (over 5 MiB, a refused path) refuse the switch;
   `--accept-left-out` moves the rest and leaves those in the backup.

The runbook for one workspace and for many, the states and the refusals of the first step are in
`../config-volume/README.md`, "Operator runbook: the switch". `--one-tree` alone does the last
step for a workspace that has `config_volume`, `path_access` and `/Project`.

The operator route (`PUT /v1/admin/api/projects/:id/features`) does the last step for at most
500 files and 25 MB, else 413 `one_tree_use_script`.

| Code | What to do |
|---|---|
| `one_tree_not_ready` | Import the config; turn `path_access` on |
| `one_tree_project_folder_missing` | Run `--switch`: it makes the folder |
| `one_tree_path_collision` | Two files claim one path, or a person made `/Memory`: move or rename one |
| `one_tree_files_left_out` | Shrink or move the files, or `--accept-left-out` |
| `one_tree_files_moving`, `one_tree_sync_busy` | Run it again |
| `one_tree_running` | Another switch runs, or one stopped less than 3 minutes ago: run it again after that |
| `one_tree_already_on` | Nothing: the workspace has one tree, and a switch that had stopped is finished |
| `one_tree_access_changes` | Shares cannot express everybody's level. The message says why: a member who may do less than their role, two files with different levels on one path, or over 5,000 rows. Change those, then run it again |
| `one_tree_storage_full`, `one_tree_too_large` | Free space; the tree is over the script's bound |

#### Off

Off is refused: 409 `one_tree_off_refused`, for `config_one_tree`, `path_access` and
`config_volume`. `/Project` is as old as the switch, so off would bring old files back.
Fix the workspace forward, or restore an earlier config version. The kill switch
(`KORTIX_CONFIG_VOLUMES=off`) turns every config volume off, and with it one tree: the
workspace then runs from git and shows the old `/Project` until the switch is back.

`platformDefault` cannot become `true` alone: an existing workspace would have the flag
on without a move. Switch the existing workspaces first.

#### Rules worth knowing

- With one tree a person who reads a file and saves it makes a change request (202), as
  for config. `/Project` refused the save.
- An agent without `project.file.read` reads nothing outside `/Config/agents`. A
  `/Project` share to such an agent stops working.
- A new file takes the level of its folder. In a folder the switch narrowed, that is the
  lower level.
- A share on a `/Project` folder with no file is dropped: the volume has no empty folder.
- Files that `.gitignore` names, or that hold a secret, stay out of the repository.
- An artifact of the old project folder opens at its new place, read only.

#### Measured (local stack, real storage and a real GitHub repository, synthetic files, 2026-12-23)

| Step | 7,003 files, 61 MB |
|---|---|
| `--project-folder` | 413 s |
| `--one-tree --dry-run` | 64 s |
| `--one-tree` | 314 s (5,836 files to the volume, 1,167 to `/Memory`) |
| One save on the full tree | 1.5 s |

1,000 sampled files had git's bytes. On a small workspace with GitHub sync on, the switch
took 3.2 s; the passes after it made no delete, no duplicate and no echo commit, and an
edit went through in each direction.

### Phases

| Phase | Content |
|---|---|
| P0 | Measure (done) |
| P1 | The flag; path classes; saves, Files, access, versions, export and GitHub sync take every non-memory path; the release keeps runtime config only |
| P2 | The writable `/workspace` copy in the box; the archive route; the explicit save (built, branch `one-tree-session`) |
| P3 | `/Project/Memory` → `/Memory` |
| P4 | Apps: `kortix apps source/stage` read `/workspace/apps/<slug>`; deploy source is the tree path (built, branch `one-tree-session`) |
| P5 | Migration of a workspace with `/Project`: dry run, files to the volume at their repository paths (in batches of the per-change bounds), memory to `/Memory` |
| P6 | GitHub sync: one mapping, repository ↔ tree, plus `memory/` ↔ `/Memory` |
| P7 | Delete `/Project`: project folder import and access, the `/drives/project` mount, labels, skills, docs |
| P8 | Verify: fresh workspace, a dev copy of the company workspace, then prod under the config watch alarms |

## Open

- D0: the split was designed to avoid reloads and rebuilds; P0 and the release rule
  above answer that. Show Marko before the flag goes on anywhere.
- Boot cost of the background archive for an agent that reads the whole tree (P2
  measures it).
