---
recorded: 2026-12-07T17:13:01Z
incident_date: 2026-12-05
supersedes: 2026-12-05T164151Z-bound-inflate-per-entry-work-and-git-output-wherever-the-api.md
---
# Let git index-pack fetch a pushed thin pack's missing bases through a promisor quarantine; never parse a pushed pack in the API process

**Rule:** The push check gets a thin pack's missing bases from git, not from a walk of the pack. Make its quarantine a partial clone of the mirror's upstream for `git index-pack --fix-thin` alone: the store's credential as an environment, never a file; `GIT_NO_LAZY_FETCH` unset for that one command; the check's deadline and a pack bound (`MAX_QUARANTINE_PACK_BYTES`). Every git child of the check leads its own process group, and every stop kills the group, so the fetch git starts dies with it. Every other read of the check keeps `GIT_NO_LAZY_FETCH` and fetches into the mirror by name. The rest of the superseded entry stands: each git child's output is bounded, and the quarantine is removed only after its child exits.

**Trigger surface:** Code that reads a pushed pack or fetches objects for one (`apps/api/src/projects/git/push-manifest-check.ts`), and any new git command of the API that would fetch on its own.

**Incident:** 2026-12-05, P4.8 of the Config Volume Plan. The bounded walk of each pushed pack (`pack-ref-deltas.ts`) stopped at a large incompressible file, so later bases were never fetched; `git index-pack` then failed naming no object, and the check could not decide the push. The owner chose to delete the walk and let git fetch the bases (P4.8b). The superseded entry's walk bounds and its enforcer `pack-ref-deltas.test.ts` are gone with it.

**Enforcement:** `apps/api/src/projects/git/push-manifest-check.test.ts`: a base the partial mirror lacks behind a 1 MiB file is fetched and both checks decide, and the mirror stays without it; past the deadline the whole process group of `index-pack` dies, a child it started included; a quarantine past `MAX_QUARANTINE_PACK_BYTES` stops it.
