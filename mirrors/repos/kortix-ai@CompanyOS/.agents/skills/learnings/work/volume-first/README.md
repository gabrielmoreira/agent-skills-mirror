---
title: Volume first — the workspace is one volume, git is a background sync, no change requests
status: planned (Marko, 2026-11-30, "can we tackle this"); P0–P4 below; nothing built except the stopgap #13386 (645507ffbc)
owner: Marko (decisions); canonical branch `volume-first`
updated: 2026-11-30
---

# Volume first

## The intent (Marko, 2026-11-30)

- "Fully remove git from day-to-day workflows, make everything shared-FS
  based. One shared config that gets edited."
- "You can still have a git sync for data sovereignty. But it's an opt-in
  sync; you can also select an S3 sync."
- "The entire Kortix workspace, all data, forms one volume / S3 bucket."
- "I hate change requests. Just decide what can change stuff and what can't."
- "Explicit pull requests are useless with so much collaborative data coming
  in." "There are so many you can't even review them all." "It should all
  just be volume and fluid."
- "Git as a secondary thing for sure. Not as primary anymore."

It continues the direction decided on 2026-11-02
([`project-repository-access/`](../project-repository-access/README.md),
"Target architecture"), and the change request half of
[`event-core/`](../event-core/README.md) and
[`change-request-auto-merge/`](../change-request-auto-merge/README.md).

## The problem, measured

- Every config change is a git commit. An agent in a session may push only to
  its own branch (`apps/api/src/git-proxy/ref-policy.ts:162-187`), so each of
  its changes becomes a change request a person merges.
- The merge checked the change, then refused with `409 CR_HEAD_MOVED` when
  `main` moved in the seconds before it (`projects/git/merge.ts:483`). With
  many agents pushing, that was the common case. Stopgap #13386 re-runs the
  check up to 3 times.
- Two change requests that touch the same file conflict. A builder agent
  rebases, re-tests and merges again.
- About 20 call sites read `kortix.yaml` through each API replica's git copy
  (`readManifestFromRepo`, `projects/git/files.ts:598`), including every
  connector call (`lib/session-token-grant.ts:548`).
- Size of the git and change request machinery (non-test lines): git proxy
  3,147; `projects/git/` 6,248; `config-releases/` 3,270; change requests
  2,745 (with tests); CLI `cr` 858. 77 non-test files in `packages/ui` name
  change requests.

## What exists to build on

- One Platinum volume per project already holds Drive files, artifacts and
  memory pages (`drives/service.ts:207-272`, volume `kd-<driveId[0:20]>`,
  `sync_mode: drive`).
- Folder grants read / write / manage exist for people and agents
  (`kortix.role_assignments`, object type `folder`, `drives/folders.ts`).
  Boxes get only their granted folders, as `subdir` mounts, read-only or
  read-write (`service.ts:977-979`). Platinum has no per-path permission inside
  a volume; the mount is the boundary.
- Writes take `If-Match`; a stale write answers `409 file_changed`
  (`drives/volumes.ts:515-532`).
- Concurrent writers on mounts: last writer wins per file, the other version
  is kept as `f (conflict <date> <time>).txt` (Platinum `docs/volumes.md:353-363`).
- History: every commit is a version of the whole volume; read a file at a
  commit with `at=`; restore adds a commit (`routes.ts:1506-1562`).
- Fork is instant (Platinum `docs/volumes.md:436-473`).

**History is not infinite today** (verified 2026-11-30):
`platinum/apps/api/src/vol/policy.ts:36` `RETENTION_DAYS = 7`, one platform
number. `vol/gc.ts` `computeRetained` keeps the newest 50 head commits, plus
commits younger than 7 days thinned to one per 10 minutes after an hour;
`api`, `restore` and `fork` commits are exempt from thinning only, not from
the 7 days. Tags pin a commit (100 per volume).

## Target

```
kd-<workspace>          the existing Drive volume = the workspace volume
├── config/             kortix.yaml, agents/, skills/, prompts   (today: the git repository)
├── Users/<name>/       exists
├── <shared drives>/    exists (flag shared_drives)
├── Channels/<id>/      exists
├── artifacts, memory   exist
└── Sessions/<id>/      later: stateless-sessions; needs a sync mode per folder in Platinum
```

### Volume vs database

- **Volume:** content a person or an agent reads or edits as a file.
- **Database:** identity, members, grants, secrets (never on the volume),
  billing, runtime state (sessions, trigger executions), search index, audit,
  and caches derived from the volume (the compiled config, keyed by volume
  commit id).

### Who may change what (replaces change requests)

- `config` write is a scope like any folder grant. It is given to any agent or
  person, on `config/` or a subpath. No agent holds it by default (D1).
- Every allowed write is live at once and is a version. Restore is one click.
- Boxes mount `config/` read-only. Config writes go through the API: the
  `kortix config` CLI, the file editor, the existing agent/trigger/connector/
  skill routes. Reason: the API write is the one point that knows who wrote,
  so it checks the scope, validates the schema, checks escalation and records
  the author. Revisit read-write mounts if Platinum records an author per
  commit.
- A write that fails schema validation answers `422`. A config that is invalid
  anyway (an old version, an import) never takes the workspace down: the
  reader runs the last valid version and shows the issue (the logic of
  `manifest-io.ts:72-106`, moved to volume commits).
- A person approves one case only: an agent write that grants more than the
  agent holds (`iam/agent-grant-ceiling.ts`). That is one card in Review, not
  a change request (D2).

### Branches

- Config and workspace data: none. One live tree, its history, restore.
- Trying a risky change: fork the volume. Evals and trial workspaces
  (`evals/trial-workspace.ts`) use a fork.
- Code repositories an agent works on (the customer's own software): out of
  scope. Git and GitHub pull requests stay; they are that repository's
  process.

### Two writers on one file

- API writes carry `If-Match`; the CLI re-reads and retries, or reports the
  conflict to the agent. No write is lost silently.
- Direct writes on read-write Drive folders: last writer wins per file, the
  other version is kept as a conflict copy. No locks.

### Sync (opt-in, background)

- Git: two-way is the default target (Marko). The volume stays canonical. A
  config change becomes a commit on the chosen branch; a push to that branch
  applies as a normal write with the same scope, validation and escalation
  check. Conflict rule and debounce: open (D4).
- S3: Platinum bucket export exists but is a copy (deletes are never copied,
  10k objects / 10 GiB per run). A mirror needs delete propagation in
  Platinum.

## Phases (flag `config_volume`)

| Phase | Work | Proof |
|---|---|---|
| P0 Platinum | Retention per volume, or per path: `config/` forever (D3) | `GET /v1/drives/:id/versions` lists a config write older than 7 days on a test volume with the policy set |
| P1 Reads | One `ConfigSource` (git \| volume) behind the ~20 readers; import copies the `main` tip into `config/`; API writers write the volume; compiled config cached by volume commit id | session create, `/detail`, triggers and per-call grants read the volume; an edit applies on the next prompt |
| P2 No change requests | `config` scope per path; `kortix config` CLI; `422` on write, last-valid on read; escalation card; Versions panel with restore; change request UI hidden under the flag | an agent with the scope edits config live; one without gets `403`; an escalation waits on the card; restore works |
| P3 Sync | Git two-way (D4), then S3 mirror | a config change appears as a GitHub commit; a push lands on the volume through the same checks |
| P4 Cutover | Migrate every workspace; new workspaces get no repository; delete change requests (API, CLI `cr`, UI); shrink the git copy, git proxy and config releases | census: 0 workspaces on the git path |

## Open decisions

See [`decisions.md`](decisions.md).

## How to pick it up

1. Read the decisions. P1 does not depend on D3 or D4.
2. P0 lives in the Platinum repository (`vol/policy.ts`, `vol/gc.ts`).
3. P1 starts at `projects/git/files.ts` `readManifestFromRepo` and its callers
   (list in "The problem"), and `drives/volumes.ts` for the volume side.
