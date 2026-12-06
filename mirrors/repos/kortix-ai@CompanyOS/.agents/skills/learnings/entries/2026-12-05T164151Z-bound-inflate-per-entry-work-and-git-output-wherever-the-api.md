---
recorded: 2026-12-05T16:41:51Z
incident_date: 2026-12-05
---
# Bound inflate, per-entry work and git output wherever the API reads a pushed pack, and kill the check's git children at its deadline

**Rule:** API code that reads a pushed pack bounds its work before it starts, because a clock cannot stop one synchronous call. Decompression and per-entry work need their own bounds: cap each inflate's output at the entry's declared size (`maxOutputLength`) and its input, since a zlib stream can cost inflate work with no output, and cap the entries a walk reads and the total it inflates (`apps/api/src/projects/git/pack-ref-deltas.ts`). Size an input bound from the costliest stream you can build, not a typical one: the worst measured stream cost about 4 times what a first probe found. A walk that stops early leaves the later thin-pack bases unfetched; `git index-pack` then fails and names no object, so the check cannot decide that push. Every git child of the push check may write at most `MAX_GIT_OUTPUT_BYTES` and is killed by pid past it or at `CHECK_TIMEOUT_MS`, and the check removes its temporary repository only after that child exits (`push-manifest-check.ts`). A read that hits a bound decides nothing: the check answers "cannot decide", never a verdict from partial output.

**Trigger surface:** Writing or reviewing API code that decompresses, walks, or spawns a process on client bytes: the push check, the receive-pack sections (`apps/api/src/git-proxy/receive-pack.ts`), or a new reader of packs, archives, or compressed uploads.

**Incident:** 2026-12-05, found by a security review, not by an outage. The push check's pack walk and its git reads had no such bounds on a checked push to a workspace's default branch, and the push-option section had no size bound. One push could hold an API process. The PR that adds this entry adds the bounds; a push-option section past its bound answers 400 like a malformed one.

**Enforcement:** `apps/api/src/projects/git/pack-ref-deltas.test.ts` (each walk bound), `apps/api/src/projects/git/push-manifest-check.test.ts` (the output bound, the manifest size, the kill by pid and the removal after the child exits, a malformed pack that starts no git process, and a file before the edited manifest that the walk passes or stops at, on a partial store), `apps/api/src/git-proxy/receive-pack.test.ts`, and the flow `GH-19` (the push-option bound on a running API).
