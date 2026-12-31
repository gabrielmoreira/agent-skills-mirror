# Recover without wasting a trial

Read the saved result before rerunning anything. Reuse the exact session and attempt for the same hypothesis. Never send a placeholder edit.

| Signal | Next move |
|---|---|
| `missingEdit` | Follow the draft read action for the unchanged file. If `projectChanged` is set, preserve live edits and reconstruct only your intended change in the trial. |
| Missing or ambiguous `oldText` | Read the exact prepared path. Include enough surrounding lines for one match. Replacements within one file run in order. A failed submission may already have changed the draft if verification was interrupted. |
| Wrong scope | Choose `fast_prepare` with the correct primary and additional targets. Limit edits to application sources. A timing driver, tests or a new native file cannot be supplied as an inline replacement. |
| Replay unavailable | Inspect `scan.notes` and the executed symbol. Choose a reached target or a representative replay driver. State the weaker coverage if using a whole-command check. Never drop a required check. |
| `rebuild_required` or `port_build_only` | Set `[checks].build` in `fast.toml`, using a workload that launches the project-relative build output. Keep generated files out of the snapshot. Rescan and verify using the new session. Send `build` on `fast_verify` for an existing port attempt. |
| Rejected without timings | Read the failing output, replay, build or scope check. Repair that condition first. |
| Rejected after timing | Check caps, elapsed allowance and project checks. Try another mechanism or a larger measured caller. Keep the same thresholds. |
| Inconclusive | Read the interval, recheck and noise. Repeat only a promising result with justified additional runs inside budget. |
| Timeout or cancellation | Read `fast_status` first. If staged, resume the same attempt without resending edits. Preserve required confirmation. |

For a draft prepared in `s1` as `a1`, read `fast_status` with `{"action":"context","session":"s1","attempt":"a1","lines":"1:30","compact":true}`. An illustrative `fast_verify` call is `{"session":"s1","attempt":"a1","edits":[{"file":"lib.py","oldText":"return len(list(ids))","newText":"return len(ids)"}],"compact":true}`. Substitute actual IDs and source. This edit requires an already sized collection with equivalent behavior.

For multiple files include all replacements in the same submission. Preserve the signature, object identity, exceptions, output, mutation and write contracts. Watch for caller-specific assumptions.
