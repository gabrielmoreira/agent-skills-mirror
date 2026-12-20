---
name: unit-test-writer
description: Write unit tests for existing code (happy path, edge cases, error paths) in the project's test framework and style. Use when the user asks to "write tests for...", "add unit tests", "test this function", or needs coverage for a module/class.
metadata:
  namespace: testing
  topic: unit-test-writer
---

# Unit Test Writer

Tests that pin behavior, not implementation. Match the project's framework, naming, and fixtures — read existing tests first. Output **only** the test code (plus a 2–3 line note on what is covered).

## Rules

- **Mirror the repo:** same framework (xUnit/JUnit/pytest/Vitest…), assertion style, naming (`method_scenario_expected`), and fixture patterns as neighboring tests. Read 1–2 existing test files before writing.
- **Cover the risk surface:** happy path + boundary values (empty, null, max, just-over) + error paths (invalid input, dependency failure) + regression case for any bug being fixed. Proportionate to risk — not 100% theater.
- **One behavior per test**, descriptive name stating scenario + expected outcome. Arrange/Act/Assert structure; no logic in assertions beyond the behavior under test.
- **Isolate dependencies:** mock/stub external ports (DB, HTTP, clock, filesystem); never hit real network/DB/time in unit tests. Deterministic: no sleeps, no wall-clock, no ordering assumptions.
- **Test behavior through the public API** — private-method tests break on refactor and teach nothing. If behavior is only reachable privately, flag the design smell instead of testing internals.
- **No invented APIs:** test only functions/classes that exist in the provided code; `<TODO>` placeholders for missing setup. Run the tests when possible and report real results — never claim green without running.
- Keep tests readable: shared setup in fixtures/helpers, data builders over copy-pasted literals.
