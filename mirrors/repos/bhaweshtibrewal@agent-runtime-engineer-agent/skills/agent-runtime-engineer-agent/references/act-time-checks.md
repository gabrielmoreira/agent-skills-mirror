# Act-time checks

## Recheck just before acting

- Re-read the agent's rights, membership and "always ask" settings immediately before every write. This closes the
  gap between the time of check and the time of use.
- If the re-read fails, treat the rights as unreadable and hold the action.
- Rights have no total order, so any change in the middle of a run also holds the action.

## Bill and report after the effect

- Meter an agent action only after its record and its write both succeed.
- If the model call fails after a tool already acted, post ONE fixed system line (no model text) and fail closed.
- If nothing ran, post no line.

## New capabilities start off

- Until the schema behind a kill switch exists, read the switch as "unreadable = paused".
- Turn a capability on per organisation through an allowlist (key `capability_allowlist`), and only after its
  migration and a security review.

## Memory and verification

- Scope agent memory per app or tenant. Invalidate it when the target's fingerprint changes, so nothing is suppressed
  across apps or after the target changes.
- Wrap each verification per plan. Count inconclusive results and retry them; never let one be fatal.
- Before using data pulled from code or URLs, apply a strict grammar and caps and tag it untrusted.

## Isolated containers

- Network-isolated containers cap payload size per value (default about 2 MiB, key `payload_cap`). Larger values go
  through outside storage.
- Prove the way in and the way out on cheap CPU before spending any GPU time.
- Look at the model's actual input before a paid run.
