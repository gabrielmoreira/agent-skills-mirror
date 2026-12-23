---
recorded: 2026-12-22T22:43:25Z
incident_date: 2026-12-22
supersedes: 2026-12-22T214654Z-bound-the-git-processes-of-background-work-a-page-read-start.md
---
# Measure a background rating on a real-size workspace tree, not a toy manifest, and skip every read whose input the change does not touch

**Rule:** A budget test of a background job that reads config builds the shape of a real workspace: a kortix.yaml that imports many files, many agents, a tree of thousands of files. A toy manifest hides costs that grow per imported file. The Review risk rating skips both manifest reads when the merge changes no `.yaml`, `.yml` or `.toml` file and no root manifest (`classifyCommits(..., { skipUnchangedManifest: true })`): the manifest is the root file plus the YAML files it imports, so it is the same at both ends. The merge and the revert still read both. Everything the superseded entry says about the per-agent release check and the kept rating stays true.

**Trigger surface:** Writing a git or statement budget test; changing `readManifestFromRepo` or import resolution in `projects/git/files.ts`; adding a caller of `classifyCommits` or a background reader of the manifest; a CPU spike that a toy reproduction does not show.

**Incident:** 2026-12-22, the same incident as the superseded entry. Its first fix (#14942) was measured on a 12-agent manifest without imports, where one rating fell from 114 to 43 git processes. On dev, a copy of the internal workspace still spent about 1,800 git processes on one rating after a head move. A trace with a stack per git call showed why: the workspace's kortix.yaml imports about 150 files, and reading it costs about five git processes per imported file (`ls-tree`, `log`, two `cat-file`, `show`), at the base and at the merge result. The per-agent release check had been the smaller part. The kept rating still stopped the 10-minute re-rating; a head move or a base move (any merge into main) still re-rated each open change request at full cost. With the skip, one rating on that tree starts 36 git processes instead of 1,753, with the same result.

**Enforcement:** `apps/api/src/__tests__/integration-change-request-risk-manifest-imports-cost-http.test.ts`: with 40 imported agent files, a change to a note and a `.ts` file is rated with at most 50 git processes (455 before the fix), and a change that widens a grant in one imported file is still rated `grant_change`.
