---
recorded: 2026-12-01T16:40:35Z
incident_date: 2026-11-28
---
# Stop the agent's tool commands before you relaunch or park a silent daemon; a memory snapshot brings a starved box back on every wake

**Rule:** When a running box's daemon is silent on its own loopback, kill the agent's tool commands first (`tool-relief.sh`: process groups a `bash`/`sh` child of the daemon leads, never Claude Code), then re-check the loopback before any relaunch or park. A script that runs on a starved box forks nothing before its kill.

**Trigger surface:** `bootstrapLegacyRuntime` and anything else that relaunches, parks, restarts or stops a box whose daemon does not answer; any script sent over provider exec to a box that may be thrashing.

**Incident:** 2026-11-28, prod, one session unusable for 2 days. An agent bash call started 40 CLI processes at once (~100 MB each) on a 4 GB box. RAM and swap filled (load ~100), the daemon stopped answering, and the exec relaunch timed out. Each wake restored the memory snapshot with the same 40 processes. The daemon logged no resource tick for 8 h of box time. A manual kill of that process group freed 2.5 GB and the session resumed. A first relief script that forked ~10 processes per command timed out after 60 s on a starved dev box; the fork-free one killed 40 processes in 4.4 s, and the daemon answered 10 s later.

**Enforcement:** `apps/api/src/projects/lib/legacy-runtime-bootstrap.test.ts` ("a daemon starved by the agent tool commands …", "… still silent after its tool commands are stopped is relaunched", "a relief exec that reports nothing …"). None yet for the park path: a stop that discards the memory image (Platinum `stop` without memory), then a cold boot on the next start.
