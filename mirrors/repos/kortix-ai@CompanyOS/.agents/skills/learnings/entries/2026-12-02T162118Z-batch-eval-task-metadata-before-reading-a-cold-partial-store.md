---
recorded: 2026-12-02T16:21:18Z
incident_date: 2026-12-02
---
# Batch eval task metadata before reading a cold partial store

**Rule:** Before discovering repository eval tasks, prefetch only their metadata with `prefetchRepoFiles`. Keep test payloads and data blobs out of planning.

**Trigger surface:** `projects/evals/task-source.ts` task discovery on partial project stores.

**Incident:** 2026-12-02, v0.16.9, KRTX-5375. Four job creates reached the 25 s deadline; three spent 24 s in git. Eight synthetic tasks reproduced 18 packs before batching and at most 4 afterward.

**Enforcement:** `task-source.partial-store.test.ts` uses a real cold partial store, caps fetch packs, checks warm reads, pinned multi-step metadata and unfetched payloads.
