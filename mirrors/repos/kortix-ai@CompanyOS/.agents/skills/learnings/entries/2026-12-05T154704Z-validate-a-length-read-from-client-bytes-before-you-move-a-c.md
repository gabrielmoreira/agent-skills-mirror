---
recorded: 2026-12-05T15:47:04Z
incident_date: 2026-12-05
---
# Validate a length read from client bytes before you move a cursor by it, and bound every parser loop by the input

**Rule:** Check every length that a parser reads from client or upstream bytes before the cursor moves by it. Every loop over those bytes advances at least one fixed unit per step, so it ends within its input. In the git proxy every pkt-line header goes through `pktLineLength` (`apps/api/src/git-proxy/receive-pack.ts`): 4 hex digits, `0000` is a flush-pkt, a length of 1 to 3 is invalid, and each step advances at least 4 bytes. Never read a header with a bare `parseInt`, and never write a second copy of the rule.

**Trigger surface:** Writing or reviewing a reader of a wire format in the API: the receive-pack command section, the push-option section, the receive-pack answer, a pack, or any other length-prefixed framing from a client or an upstream.

**Incident:** 2026-12-05, found by a security review, not by an outage. The push-option walk of the git proxy's push gate (`packOf` in `apps/api/src/git-proxy/index.ts`) read each length with a bare `parseInt` and no minimum. It ran for every checked push to a workspace's default branch since #11641 (2026-11-03). One push could stop one API process. The command parser in `receive-pack.ts` already checked its lengths; the walk had its own copy of the rule without the checks. The PR that adds this entry moves the walk to `receive-pack.ts` as `packAfterCommands`, and an invalid push-option section answers 400 with nothing forwarded.

**Enforcement:** `apps/api/src/git-proxy/receive-pack.test.ts` (`pktLineLength`, `packAfterCommands`), `apps/api/src/git-proxy/receive-pack-gate.test.ts` (an invalid push-option section answers 400 and nothing reaches the upstream), and the flow `GH-19`, which sends such pushes to a running API. A new copy of the length rule has no automatic check: reuse `pktLineLength`.
