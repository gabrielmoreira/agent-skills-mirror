# Test design

## Properties

For a test you dislike, find the property it lacks: isolated (same result in any order), composable, deterministic, fast, writable, readable, behavioral (fails when behavior changes), structure-insensitive (survives a refactor), automated, specific (the cause of a failure is obvious), predictive (passing means fit for production), inspiring confidence.

## Smells

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Refactoring breaks many tests | Tests pinned to private functions, internal state, or call order | Test through the public interface; delete the redundant fine-grained tests |
| Huge Arrange section | The unit has too many dependencies | Split its responsibilities; build test data with builders or factories |
| Mocks returning mocks | The code reaches through its collaborators | Tell, don't ask; introduce a role interface |
| Flaky tests | Real time, timers, network, shared state, animations | Inject the clock, fake timers, intercept the network, reset state per test |
| Slow suite | Too many tests at the end-to-end level, or heavy setup | Move each test to the cheapest level that gives confidence |
| Tests pass but bugs ship | Weak assertions, or tests that check the mocks | Assert the outcomes a caller sees; run mutation testing |
| Long stretches in red | Steps too big, or the wrong test order | Revert and pick a smaller test ([getting-to-green.md](getting-to-green.md)) |
| Snapshots updated without reading | Snapshots as the default assertion | Targeted assertions; snapshots only for small, stable outputs |
| Coverage chased as a goal | Tests written to touch lines | Treat an uncovered line as a question, not a target |

## Test doubles

| Double | What it is |
| --- | --- |
| **Dummy** | Passed around to satisfy a signature, never used |
| **Stub** | Returns canned answers |
| **Spy** | A stub that also records how it was called |
| **Mock** | Pre-programmed with the calls it expects to receive |
| **Fake** | A working, simplified implementation, such as an in-memory store |

Prefer tests that verify state, and put doubles at the boundaries only:

- **Wrap what you don't own** (an HTTP client, a storage service, a platform SDK) behind a thin adapter, double the adapter, and cover the adapter itself with a few integration tests.
- **Prefer fakes for stateful dependencies**, such as an in-memory store.
- **Mock roles, not objects.** Needing many mocks, or mocking a value object, signals a design problem.
- **Intercept HTTP at the network layer** (a request interceptor, a local stub server) rather than stubbing your own HTTP wrapper in every test.

## Checking test strength

- **Mutation testing**: a surviving mutant marks a weak test.
- **Property-based tests**: generated inputs against an invariant, for parsers, encoders, and date logic.
