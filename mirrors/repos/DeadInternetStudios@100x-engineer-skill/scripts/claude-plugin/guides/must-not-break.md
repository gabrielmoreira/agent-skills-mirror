# Test the failure that would cost the owner most

Choose one critical failure, or two if they are independent. “Sign-in works” is too broad. “Refreshing after an expired session never shows another person’s data” can be tested locally with synthetic identities. Set the expected result before touching the implementation.

Pick a kind in `references/kinds.md`. For logic, define the relevant properties in `references/properties.md`. Use a realistic case, a boundary and a negative control that should fail. A passing run means little without knowing that the check can see the failure.

## Keep the evidence

For every kind except screen-sizes, keep the redacted check output in `.100x/must-not-break/<kind>.txt`. Include the actual counts and test conditions. The CLI omits raw output from proof and verification records. For counts, review and approve a check that writes only its measured, sanitized summary to that specific file. Inspect the file after the check. Never infer counts from an exit code. Preserve an earlier failure separately when the fix turns it green. Never copy secrets, command strings from a ledger or entire response bodies. A missing test is a skipped check with its reason.

For screen-sizes, use `references/shots.md` and the approved local origin. Run `100x claude shots http://127.0.0.1:5173 --label must-not-break --matrix all-rotate --resize-test` with the approved path through the app. Inspect the signed result. A typed count cannot replace the capture.

Record what happened, for example `100x claude run push mustNotBreak '{"kind":"numbers","status":"pass","summary":"18 of 18 hand-calculated totals matched"}'`. Use the real kind, one of pass, fail or skipped, and a measured result or a specific reason. Update a prior record of the same kind rather than duplicating it.

Run `100x claude finish --check --stage must-not-break` after the last polish pass. This checks pass evidence and property coverage. The complete finish check also reads the recorded results. Correct a missing check or leave an explicit gap. Never change the gate to make a run appear ready.
