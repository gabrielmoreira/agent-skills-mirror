---
recorded: 2026-12-22T14:18:44Z
incident_date: 2026-12-22
---
# Leave a synced file out only when storage refuses its path; any other refusal waits for the next pass

**Rule:** The GitHub sync keeps a file it left out until the file changes on one side (`openItems` in `projects/repo-sync/pass.ts`). So a `/Project` write may become `path_rejected` only when storage refuses the path itself: a `400`, or a `409` `is_a_directory` / `not_a_directory`. Every other `409` (`head_moved`, `sharedfs_writers_full`, `volume_busy`, `index_pending`, a code this API does not know yet) is `busy`: the file waits for the next pass, and `writeFolderFiles` logs the codes. A new storage code is never a permanent hold by default.

**Trigger surface:** Changing `outcome()` in `projects/repo-sync/folder-side.ts`, adding a storage error code in `drives/volumes.ts`, or adding a hold reason to the sync. Also: a sync status that names `path_rejected` for a file whose name storage takes when a person saves it.

**Incident:** 2026-12-22, prod, the first sync pass after an internal workspace turned on `config_volume`. Storage was also busy with the switch's import into the same volume. It answered 7 of a few dozen new GitHub files with a 400/409 that `outcome()` did not know, and the sync filed all 7 as `path_rejected`. The same files saved by hand (`kortix drive put`) landed at once. Nothing logged the storage code, so the cause stayed unknown. Without the hand copy, the 7 files would have stayed out of `/Project` until somebody edited them. The same pushes on the dev copy (2, then 18 new files under new folders) all landed. Fix: branch `view-read-cost`.

**Enforcement:** `apps/api/src/__tests__/integration-repo-sync-storage-refusals.test.ts`: a write refused once with `409 head_moved`, `sharedfs_writers_full`, `volume_busy` or an unknown code lands on a later pass and holds nothing, and a `409 is_a_directory` / `not_a_directory` or a `400` keeps the file out as `path_rejected` while the other files land. The fake storage knob is `platinum.refusedWrites`.

**Update 2026-12-24:** The cause of the refusals is known from the code. A create on a block volume lands only on the exact head storage read, so the sync's own 8 parallel creates refused each other with `head_moved`. A block volume now takes one write at a time, and `head_moved` is sent again inside the pass. A file recorded as `path_rejected` by an older version also never came back: its key (the blob and the stamp) does not change. `staysOut` (`projects/repo-sync/snapshot.ts`) now keeps a file out without a new look only when the reason depends on the file alone. A folder at the path or a file above it is `path_blocked` and is decided again in every pass; a `400` is `storage_refused` and waits for the file to change. **Rule:** a hold record names every input its reason depends on, or the pass decides it again. Enforced by `integration-repo-sync-left-out-again.test.ts`.
