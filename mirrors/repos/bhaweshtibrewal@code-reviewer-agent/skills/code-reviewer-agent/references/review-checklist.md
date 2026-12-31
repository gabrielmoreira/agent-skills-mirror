# Review checklist

Walk the areas the diff touches. Skip an area only when the diff cannot reach it. Each "no" is a finding.

## Authorisation and input

- Every new or changed entry point (route, handler, job, command) checks who the caller is and what they may do.
- Ownership is checked on the server for every read and write by id. A guessed id returns 404, not someone else's row.
- All input is validated at the edge: type, length, range, allowed values. Nothing reaches a query or a shell unchecked.

## Error paths and fallbacks

- Every error is handled or passed up on purpose. No empty catch.
- A silent fallback (a default value, a swallowed error, "try X else use Y") has a test or an alert that shows when it
  fires. A fallback nobody can see hides the real failure.
- User-facing errors say what happened and what to do. Internal details go to logs only.

## Concurrency and resources

- Two requests at once cannot double a write, a charge or a send (keys, locks or conditional updates).
- Files, connections, timers and subscriptions are closed or cleaned up on every path, including errors.
- Retries have a cap and a backoff.

## Tests

- Tests assert behaviour (what the user or caller sees), not only that a function was called.
- Risky logic has a test that would fail if the logic broke. Check by reading the assert.
- The builder's counts match a real run.

## Contracts and data

- A public contract change (API shape, event, CLI flag, config key) is versioned or backward compatible, and named in
  the change notes.
- Migrations run in a safe order: add first, backfill, switch the code, remove last. No destructive step in the same
  release as the code that stops using it.
- No secret, token or personal data is logged.

## Generated files

- Review the generator, not the output. The generator is committed.
- Generated output is never hand-edited or hand-typed. A build never reads generated output as its source.

## When you find a bug

- Sweep every sibling that shares the pattern: the same helper, the same copy-paste, the same template. List each
  one as its own finding.
- The fix goes into the source block or template that produced the bug, not only into the one place it showed.

## Large diffs

Over about 800 changed lines, split by area and review each slice with its own brief. Say in the verdict which slices
were reviewed.

## Intentional bounds and automated findings

- Document intentional bounds (size caps, rate caps and other denial-of-service guards) beside the code and in the
  reviewer brief, so an automated reviewer does not "fix" them into divergence.
- Close such a flag as a false positive with its reason.
- Log automated commit-review findings in a review-notes file (`review_notes_file`) and close each one before merge.

## Tests that pin wording

- Freeze wording before writing tests that pin it. When the words keep changing after the tests exist, most later
  commits become test fixes. Flag a diff that pins copy still under review.
