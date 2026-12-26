---
title: Concurrent edits by agents (A5) — agents against GitHub, persons and each other
status: tested on branch `config-concurrent-edits` (2026-12-23); 4 of 6 cells as expected, cell 2 had bug B2 (fixed 2026-12-23 on branch `one-tree-migration`), cell 5 (bug B1) guarded in the file tools and recoverable since 2026-12-24
owner: Dimitrije
updated: 2026-12-24
---

# Concurrent edits by agents (A5)

Two writers change the same file at about the same time. One of them is an agent session. This file holds the expected result per case (the owner's accepted proposal), the result we observed, the tests that prove it, and the bugs.

## Bugs (observed differs from expected)

### B1 — cell 5: two agents write one `/Project` file through their mounts; the first write is lost, with no conflict copy and no version

- **Expected:** Platinum keeps the last write and a `(conflict …)` copy of the other one.
- **Observed on real Platinum:** storage keeps the last write only. It makes no `(conflict …)` copy. The overwritten write is not in the drive's version history either, so nobody can restore it.
- **Why:** a project drive is a `sharedfs` volume, mounted live with `share: node`. A mount write is a plain POSIX write: storage has nothing to merge. The code says so: `apps/api/src/drives/conflicts.ts` (`scanDriveConflicts`: "A shared volume is live: nothing merges, so storage makes no conflict copy"). The `(conflict …)` copies of kortixd's drive sync (`apps/kortix-sandbox-agent-server/src/services/drive-sync/engine.ts`) exist only for a box that is not on Platinum (`drive-sync.ts`), where the daemon copies the drive.
- **Repro (real Platinum, synthetic content, done 2026-12-23):**
  1. Create one `sharedfs` volume. Seed `/Project/notes.md` = `base\n` through the volume API.
  2. Create two boxes from the default template, each with the volume mounted at `/drives/project`, `subdir: /Project`, `share: node` (the mount `apps/api/src/drives/service.ts` gives a session).
  3. In both boxes at the same moment: `c=$(cat /drives/project/notes.md); sleep 3; printf '%s\nadded by <A|B>\n' "$c" > /drives/project/notes.md`.
  4. Read the file in both boxes and list storage. Wait 30 s. List the volume's commits and read the file at each one.
- **Result, 2 boxes on one host:** sequential writes A then B: `from B`. 200 whole-file writes each, at once: `A 199`. Read-modify-write (step 3): `line 1\nadded by B\n` (A's line lost). Write a temp file and rename it over the file: B's rename only. Storage lists `notes.md` only in all four races.
- **Result, 2 boxes on 2 hosts:** B reads A's write at once (no lag between hosts). Step 3 loses A's line in the same way. After 30 s the volume has 2 commits: the seed (`base\n`) and the final text (`line 1\nadded by B\n`). No commit holds A's write.
- **Not covered by an automated test:** the race itself. The fake Platinum of the DB suites has no mounts.

**What protects it now (2026-12-24, branch `config-switch-errors`):**

| Writer | Protection |
|---|---|
| The agent's file tools (`write`, `edit`) on any folder under `/drives`, memory included | They land only on content this session read. Otherwise nothing is written and the agent is told to read the file again. After a write the tool looks once more, 250 ms later, and tells the agent when another session replaced it. `apps/kortix-sandbox-agent-server/src/harness/pi/shared-files.ts` |
| `kortix memory set` | `If-Match` on the page it read (409), as before; `--etag` for a page read earlier |
| `kortix drive put --etag <etag>` (`cat --show-etag` names it) | `If-Match`: a changed file is refused with 409 `file_changed` |
| Shell commands, scripts, `kortix drive put` without `--etag` | **None before the write.** The replaced bytes are recoverable, below |

**Every replaced version is recoverable for about 7 days, shell writes included.** Storage keeps a history row per write of a shared volume and reads a file `at` any point, not only at the commits it lists: the probe above looked at the listed commits, so it saw no version. `GET /v1/drives/<drive_id>/files/history?path=` finds each version by asking for the file at earlier points (`apps/api/src/drives/file-history.ts`); `GET …/files/content?at=<id>` and `kortix drive cat --at` read one. Read from the storage source, tested on a fake that models it, **not yet seen on real Platinum**: do step 2 of cell 5 below before you rely on it.

**What stays unprotected:**

- A shell write replaces another session's change with no warning to anyone. Somebody has to notice and open the history.
- Two tool writes, or a tool and a shell write, inside the same moment: the check and the write are two steps on a mount. The look 250 ms later catches most of them; a replacement after that is only in the history.
- A shell write after a person's save in Files (the reverse of cell 6).
- An agent and the agents it starts inside one session count as one reader.
- A file made and deleted again between two of the points storage lists is not found.
- After about 7 days (storage's retention) a replaced version is gone.

### B2 — cell 2: the change request named no conflict before the merge (fixed 2026-12-23)

- **Was:** the merge preview of an open held change read Postgres only and answered `can_merge: true`, `conflicts: []`. Only the caller of the merge saw the 409 `MERGE_CONFLICT`.
- **Now:** `heldMergePreview` (`apps/api/src/projects/held-changes.ts`) runs the merge's own check against the live head: `can_merge: false` and the moved files in `conflicts`. `GET …/change-requests/<cr_id>` says the same in `change_request.held_merge` (`can_merge`, `conflicts`) for an open held change. A file the diff route hides from the caller is left out of `conflicts`; `can_merge` stays false.
- **Cost:** one live head read per preview; the paths are compared only when the head is not the held base. The preview waits 3 s for the config volume; working out which conflicts the caller may see counts in it, because that reads the served manifest too. Without an answer it says `can_merge: true`, `conflicts: []` and `checked: false`, and the single read leaves `held_merge` out. The merge itself still refuses without an answer.
- **Test:** the last tests of `integration-concurrent-edits-held-github.test.ts`.
- **Related, not a bug of this matrix:** the 409 text says "Close it; the agent makes the change again on the current config." Closing deletes the held files, so after a close the proposal lives only in the agent's session.

## The matrix

"Auto-merge" is a workspace with `config_volume` and `change_request_automerge` on and `path_access` off. "Drive-style" is the same workspace after the operator switch turned `path_access` on. Cells 1–3 run in both.

| # | Writer 1 | Writer 2 | File in | Expected | Actual | Verdict |
|---|---|---|---|---|---|---|
| 1 | agent session config save (auto-merge on) | GitHub push, same file | Config | the newer wins, as for a person; the loser stays in history; the agent's next save on the old version gets 409 `config_conflict` | GitHub newer: GitHub's copy on the volume and the branch; the conflict names `winner: github`, `reason: newer` and the agent's version, which still holds the agent's text; the agent's next save on that version answers 409 `config_conflict` and the volume does not move. Agent newer: the agent's copy on both sides; the pushed commit stays in the branch history; the conflict names `winner: kortix` and the pushed commit | as expected |
| 2 | agent session save held for a person | GitHub push to the same file before the merge | Config | the merge answers 409 naming the file; nothing lost; the change request stays open with a clear reason | save 202 held; the sync never sends the held change to GitHub; GitHub's copy lands on the volume; the merge answers 409 `MERGE_CONFLICT`, `conflicts: [file]`; the volume keeps GitHub's copy; the request stays `open` and its diff still holds the agent's text; before the merge the request and its preview name the conflict (B2, fixed) | as expected |
| 3 | agent A save | agent B save, same base | Config | the second gets 409 `config_conflict`; never a silent overwrite | one after the other: A 200, B 409 `config_conflict`, the head holds A. At the same moment (`Promise.all`): one 200, one 409 `config_conflict`, the head holds the winner. Two different files on the same base: both 200, both in the head (the save rebases) | as expected |
| 4 | agent session write through `/drives/project` | GitHub push | Project | the sync waits for quiet (60 s, max 10 min), then the newer wins; loser in history | while the agent writes less than 60 s apart, nothing moves (the branch tip stays the push, the folder keeps the agent's text); 60 s after the last write the newer copy wins on both sides and the other copy is a commit in the branch history (`winner: github` or `kortix`, `reason: newer`). An agent that never stops: the sync runs 10 min after the first write. Fake Platinum; the mount-write behavior it models was checked on real Platinum | as expected |
| 5 | agent A mount write | agent B mount write | Project | Platinum keeps the last write and a `(conflict …)` copy | the last write only; no conflict copy; the overwritten write is in no listed version | **differs: B1**; a tool write is refused, a replaced one is in the file's history |
| 6 | person in Files (web/API) | agent mount write | Project | `If-Match` refuses the stale write (409 `file_changed`) | the person opened version `fv_N`; the agent wrote; the save with `If-Match: "fv_N"` answers 409 `file_changed` and the agent's text stays; a re-read and a save on the new version answer 200. The same when the agent writes between the API's check and storage's write: storage refuses on `If-Match`. Fake Platinum; real Platinum answers the stale `If-Match` with 412, which the API maps to 409 `file_changed` (`apps/api/src/drives/volumes.ts`) | as expected |

The reverse of cell 6 is not in the matrix: a mount write after a person's save overwrites it with no check, because a mount has no `If-Match`. It is the same class as B1.

## Tests

All in `apps/api/src/__tests__/`, on the GitHub sync world of `helpers/repo-sync.ts` (local bare git repo, fake Platinum). The writers are in `helpers/concurrent-edits.ts`: the owner with a personal token, agent sessions minted as the session mint writes them (credential kind `agent_session`), a person on GitHub who pulls and pushes. Kortix-side writers call the real app over HTTP. The clock is `setSystemTime` and the sync's `tick(…, now)`: no test sleeps.

| File | Cell | Tests |
|---|---|---|
| `integration-concurrent-edits-github-newer.test.ts` | 1, GitHub newer | 2 (one per world) |
| `integration-concurrent-edits-agent-newer.test.ts` | 1, agent newer | 2 |
| `integration-concurrent-edits-held-github.test.ts` | 2 | 3 (one per world, plus the conflict before the merge) |
| `integration-concurrent-edits-agents.test.ts` | 3 | 2 |
| `integration-concurrent-edits-project-github.test.ts` | 4 | 3 (GitHub newer, agent newer, the 10 min cap) |
| `integration-concurrent-edits-project-files.test.ts` | 6 | 2 (write before the save, write inside the save) |

- The config world uses the layout the `path_access` switch writes (`agents/<name>.yaml`, prompt inline). The switch splits the config and the sync exports the split as a commit; the GitHub writer pulls before it pushes.
- `ageConfigHistory` (in `helpers/repo-sync.ts`) dates the setup versions a day back. Git dates a commit by the second: a setup version saved in the second of a push reads as the newer side. Without it, the Drive-style cell 1 failed 1 run in 3.
- Run: `pnpm test -- --db-only apps/api/src/__tests__/integration-concurrent-edits-<name>.test.ts` (one file or all six). Each file takes 12–25 s with 6 at once (about 5 s of it is Bun start). The existing `integration-repo-sync-conflicts.test.ts` takes 27.8 s for 7 tests: the synced workspace is the floor.

Last run on the final tree (2026-12-23):

```
[db-suites] PASS apps/api/src/__tests__/integration-concurrent-edits-agents.test.ts 2 tests 12.7s
[db-suites] PASS apps/api/src/__tests__/integration-concurrent-edits-project-files.test.ts 2 tests 16.3s
[db-suites] PASS apps/api/src/__tests__/integration-concurrent-edits-github-newer.test.ts 2 tests 20.3s
[db-suites] PASS apps/api/src/__tests__/integration-concurrent-edits-agent-newer.test.ts 2 tests 21.8s
[db-suites] PASS apps/api/src/__tests__/integration-concurrent-edits-project-github.test.ts 3 tests 22.6s
[db-suites] PASS apps/api/src/__tests__/integration-concurrent-edits-held-github.test.ts 3 tests 25.0s
[db-suites] PASS 6/6 suites, 14 tests, 26.3s
```

## Real Platinum probes (2026-12-23)

Scripts and raw output stay local (gitignored `output/`): they hold real storage ids. Content was synthetic, and every box and volume was deleted afterwards.

1. **Two boxes, one host:** the four races of B1. Result in B1.
2. **Four boxes, three hosts** (two of them on different hosts race): cross-host read lag and the version history. Result in B1. The first volume delete answered 409 `volume_busy` right after the box deletes; the second answered 204.
3. **One box, the Files save (cells 4 and 6):** a person reads `README.md` through the volume API (version `<v1>`). The box writes `# Agent\n` through its mount. The file's version, ETag, mtime (the write time, in ms) and the volume head stamp all move. A PUT with `If-Match: <v1>` answers 412 `precondition_failed` with the current entry. A PUT on the current version answers 201, and the box reads `# Person` through its mount.

What the fake models, checked against probe 3: a mount write reaches storage without the API, makes a new file version, and sets storage's mtime; a stale `If-Match` is refused. What the fake does not model: the mount itself, and races between two mounts (cell 5).

## Manual test plan on dev

For a person or agent with dev access. Use a throwaway dev workspace with `config_volume` on, GitHub sync linked to a throwaway repo, and two agent sessions (A, B) on Platinum. Read the sync with `GET /v1/workspaces/<workspace_id>/git/sync` (`status`, `problem`, `conflicts`). The sync ticks every 20 s. `POST …/git/sync/run` answers 202 `status: "due"` and marks the workspace for the next tick; it does not skip the quiet window (`withoutBusyFolder` in `apps/api/src/projects/repo-sync/pass.ts`).

**Cell 4 — mount write against a push:**
1. Agent newer: push `README.md` = `# GitHub` to `main`. Within 10 s, session A runs `printf '# Agent\n' > /drives/project/README.md`. Read the sync at 30 s: `status` waits, the branch tip is still the push. At 60 s + one tick: Files and the branch hold `# Agent`; `git log -p README.md` shows the GitHub commit; `conflicts` lists the file with the other copy's place.
2. GitHub newer: A writes `# Agent` once. 10 s later push `# GitHub`. Write nothing more. At 60 s + one tick: Files and the branch hold `# GitHub`; the agent copy is a commit in `git log -p README.md`.
3. The cap: A runs `for i in $(seq 1 14); do printf "# Agent $i\n" > /drives/project/README.md; sleep 50; done` after a push. Expect no sync of the file before 10 min from the first write, then one.

**Cell 5 — two mounts (B1):**
1. Run the B1 repro step 3 in sessions A and B at the same moment (two terminals, or one `kortix` CLI exec per session, started together).
2. Run `kortix drive history /Project/notes.md`, then `kortix drive cat /Project/notes.md --at <id>` for the version before the last. Expected: it holds the line that was lost.
3. Ask session A to read the file, change it from session B's shell, then ask A to edit it with its edit tool. Expected: the tool says "Not written" and B's text stays.

**Cell 6 — a person's save against a mount write:**
1. Open `/Project/README.md` in Files on `dev.kortix.com` and start an edit.
2. Session A writes `# Agent` to it through the mount.
3. Save in Files. Expected: the save is refused (network: `PUT …/files/content` answers 409 `file_changed`), the editor says the file changed, and Files shows `# Agent` after a reload. A save after the reload lands.

## Other observations

- With `path_access` on, an agent's config save is held when a person must decide, whatever the automerge flag and permission say (`configHoldRule` in `apps/api/src/projects/lib/config-save.ts`). Cell 1 under Drive-style ran with the agent at the level that saves.
- The `path_access` switch rewrites the config (one file per agent) and the sync pushes that commit. A clone made before the switch must pull before its next push, or GitHub refuses the push.
- Git dates a commit by the second; the config side dates a version and storage dates a file to the millisecond. Kortix wins a conflict only when its time is after the commit's landing time (`kortixIsNewer` in `apps/api/src/projects/repo-sync/pass.ts`). Example: a Kortix write at 12:00:00.400 and a push at 12:00:00.900. Git records the push at 12:00:00, so the Kortix write reads as newer and wins. Two real writers in one second are rare; a test setup hits it (see `ageConfigHistory`).

## Unverified

- Cells 1–4 and 6 end to end on dev with real sessions, the real sync worker and a real GitHub repo: the tests use the fake Platinum and a local bare repo. The manual plan above covers them.
- Cell 6 in the web editor: the API answer is tested; the editor's message on 409 was not opened in a browser.
- B1 on more than two writers. The tool guard and the file history on real Platinum: tested on local folders and on the fake only.
