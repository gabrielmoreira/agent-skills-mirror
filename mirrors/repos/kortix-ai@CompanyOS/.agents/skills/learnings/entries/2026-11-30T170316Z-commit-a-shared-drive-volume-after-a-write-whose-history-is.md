---
recorded: 2026-11-30T17:03:16Z
incident_date: 2026-11-30
---
# Commit a shared Drive volume after a write whose history is a product feature; never assume a Platinum write is its own commit

**Rule:** When a feature shows each save as a version (Memory page history, anything that reads `listVolumeCommits`), call `commitVolume(volume)` after the write. A Platinum shared volume commits on its own only every 10 minutes when something changed, and Platinum may group several writes into one commit.

**Trigger surface:** Writing to a Drive (`writeDriveVolume`, `writeVolumeFile`, `removeVolumeFile`) in code whose read side lists commits. Also any Platinum volume release that changes commit timing.

**Incident:** 2026-11-30, v0.16.8 release PR #13306. `MEMORY-4` failed the deployed smoke on staging in 3 gate runs: page history returned `[]`. Platinum's 11-29 volume release (shared group commit) put a create and the next edit into one commit, about 12 s later. The first version was lost. Users would have seen an empty or one-entry history for every My Kortix page. Prod was not affected: the gate held the release. Fixed in #13351: a Memory save or delete commits the volume. Measured on dev: history `[update, create]` at +1.2 s.

**Enforcement:** `MEMORY-4` (`tests/src/flows/memory.flow.ts`, tagged `deployed`) reads history right after the edit. It runs only where Drive storage exists: the release suite on staging, not the local profile.
