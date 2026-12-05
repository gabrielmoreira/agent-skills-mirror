---
recorded: 2026-12-04T20:32:17Z
incident_date: 2026-12-04
---
# Delete a path that may hold a bind mount by emptying the mount point, never by rm -rf of the whole tree

**Rule:** Any cleanup that deletes checkout or build directories must expect bind mounts inside them (`ptxp work localize` mounts `node_modules`, `.next` and `target` from a box's scratch disk). Empty a mount point instead of deleting it, unmount before removing its checkout, and fail one item, never the whole pass, when a mount stays.

**Trigger surface:** Editing `scripts/worktree/` (`sweep`, `autoclean`, `nuke`, `removeWorktree`) or any script that deletes under `/work`; adding a disk-cleanup job.

**Incident:** 2026-12-04, one PTXP dev box shared by several agent sessions. Every `pnpm worktree autoclean` pass aborted on `EBUSY: rm '…/apps/web/.next'` (a bind mount), so nothing was cleaned for days. `/scratch/deps` reached 100% and `/work` 98%; `pnpm install` in a new worktree failed with ENOSPC. Fixed in #13743; the fixed autoclean removed 12 idle worktrees and freed 38 GB on `/work` and 32 GB on `/scratch/deps`.

**Enforcement:** `scripts/worktree/__tests__/mounts.test.ts` (mountinfo parsing, deepest-first order) and `contract.test.ts` (the spawned `umount`/`sudo`). The EBUSY path itself has no automated test (it needs root to bind-mount); it was proven once by hand on the box.
