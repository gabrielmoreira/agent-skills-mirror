# Writing a regression test

## Steps
1. Reproduce the bug by hand and write the smallest steps that show it.
2. Write a test that fails for the same reason. Run it and see it fail.
3. Fix the bug, or hand the failing test to the owner.
4. Run the test again and see it pass. Run its neighbours too.
5. Name the test after the behaviour, not the ticket ("rejects an invite to a full team").

## Good tests
- Test behaviour through the public interface, not private details.
- One reason to fail per test.
- No sleeps. Wait on a real condition with a timeout.
- No shared state between tests. Each test sets up and tears down its own data.
- Deterministic: fixed clocks and seeded random inputs, with the seed printed on failure.
- Fast enough to run in the normal suite.

## Picking the level
- Pure logic: a unit test.
- A route or service with its database: an integration test.
- A user flow across pages: an end-to-end test with a headless browser, kept few and stable.

## Report
Give the test file, the command, the count before the fix (failing) and after (passing).
