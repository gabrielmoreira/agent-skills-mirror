# Platform diff review checklist

This is the platform layer on top of the general code review. Use the same finding format and the same severity
words as the code reviewer, so findings from both read as one list.

Read the diff file, not the working tree. Write each finding as `file:line, severity, issue, fix`.

| Severity | Meaning | Merge? |
|---|---|---|
| Critical | Security hole, data loss or leak, wrong charge, broken build | No. Must fix. |
| Major | Wrong behaviour or a missing guard or test that will bite soon | Fix before merge unless the owner accepts in writing |
| Minor | Clarity, naming, small risk | Fix or note |

## Evidence
- [ ] Tests, type check, build and lint were run and the output pasted.
- [ ] A bug fix has a test that failed before the fix.

## Auth and tenancy
- [ ] Every handler that takes a tenant id checks membership itself.
- [ ] No new guard allowlist entry without a written reason in the same diff.
- [ ] Machine keys are scoped to one tenant and a scope list.

## Data
- [ ] Only intended columns are written. No request body spread.
- [ ] State changes are conditional on the prior state.
- [ ] No new column is read or written before its migration is applied.
- [ ] Lists are bounded and paginated.

## Failure
- [ ] Permission reads that error fail closed (503), never allow.
- [ ] Privacy flags fail closed to silence.
- [ ] Errors do not echo internals or secrets.
- [ ] External calls have timeouts.

## Jobs
- [ ] One dedupe key per run. Charges keyed on the run id and made after success.
- [ ] Protected regions untouched, or changed with their review marker.

## Secrets
- [ ] No key, token or environment value in code, logs, errors or fixtures.

## Verdict
- Approve, approve with Minors noted or send back (any Critical, or a Major the owner did not accept). One fix round. A second failure goes back to planning.
