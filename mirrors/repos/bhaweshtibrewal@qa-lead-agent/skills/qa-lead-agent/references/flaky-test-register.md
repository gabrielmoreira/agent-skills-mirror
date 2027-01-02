# Flaky-test register

A trusted suite needs flaky tests tracked, owned and fixed, not ignored.

## Rule one
Rerun a failing test alone before judging it. Many failures under a full parallel run are timing limits hit under load.

## Triage
- **Fails alone:** a real failure. Fix the code or the test. Not flaky.
- **Passes alone, fails under load:** likely a timing or resource issue. Register it.
- **Fails randomly alone:** order dependence, shared state or real nondeterminism. Register it and investigate.

## Register columns

| Test | First seen | Symptom | Passes alone | Likely cause | Owner | Status |
|---|---|---|---|---|---|---|
| path/to/test::name | <date> | timeout under load | 10/10 | tight time limit | <area> | open |

## Fix patterns
- Raise a time limit only with a reason in the test.
- Remove shared state between tests.
- Replace sleeps with waiting on a real condition.
- Seed random inputs and print the seed on failure.

## Never
- Never delete or skip a flaky test without an entry and an owner.
- Never let a flaky test block a release unless it covers changed code.
