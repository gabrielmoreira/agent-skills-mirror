---
name: gas-code-test-suite-speed
description: Use for /gas-code-test-suite-speed. Use when the test suite is slow enough that people skip it, and you want to profile test time, parallelize safely, cut expensive fixtures, and keep the fast path fast.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Test suite speed

## Measure

- pytest: `--durations=25`. Jest or Vitest: built-in timing reporters. Go: `go test -json` plus a summarizer. JUnit reports from any runner.
- Split time into collection or startup, fixtures and setup, and test bodies.

## Levers

- **Parallelize.** pytest-xdist (`-n auto`), Jest and Vitest workers, `go test -p` and `t.Parallel()`, JUnit 5 parallel execution, `cargo nextest`. Tests must not share mutable state, ports, or files; give each worker its own temp dirs and databases.
- **Expensive fixtures.** Widen scope (pytest `session` or `module` scope) for read-only resources; use transactions rolled back per test instead of recreating databases; use testcontainers with reuse for real services.
- **Remove sleeps.** Replace `sleep` with polling on a condition with a timeout.
- **Fake slow boundaries.** In-memory fakes for network and clock in unit tests; keep a smaller set of integration tests against the real thing.
- **Startup.** Slow imports and app boots multiply by test count. Lazy imports, smaller test apps.
- **Test pyramid.** Many fast unit tests, fewer integration, few end to end. Move logic checks down the pyramid.
- **Run subsets locally.** Watch mode and "tests related to changed files" (Jest `--onlyChanged`, `pytest --lf`, `nx affected`).

## Pitfalls

- Parallelism exposing hidden order dependence. Randomize order (pytest-randomly) to find it, then fix.
- Session-scoped fixtures that tests mutate.
- Mocking so much that tests no longer catch real bugs. Speed that removes signal is a loss.

## Checklist

- [ ] Slowest 25 tests and fixtures listed
- [ ] Parallel runner enabled with isolated resources
- [ ] Sleeps replaced with condition waits
- [ ] Fixture scopes reviewed
- [ ] Wall time before and after recorded

## Sources

- pytest durations and fixtures: https://docs.pytest.org/
- pytest-xdist: https://pytest-xdist.readthedocs.io/
- cargo-nextest: https://nexte.st/
- Testcontainers: https://testcontainers.com/
- Go testing package: https://pkg.go.dev/testing
