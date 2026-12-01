# Test design

Use this when a test needs a test double, when a test feels wrong, or when the suite shows a smell.

## Diagnose a test: Test Desiderata

Twelve properties of a good test. They trade off against each other, and no test maximizes all of them. For a test you dislike, find the property it lacks.

| Property | Meaning | Property | Meaning |
| --- | --- | --- | --- |
| **Isolated** | Same result in any run order | **Behavioral** | Sensitive to changes in behavior |
| **Composable** | Dimensions tested separately, then combined | **Structure-insensitive** | Unaffected by changes in structure |
| **Deterministic** | Same result when nothing changes | **Automated** | Runs without a person |
| **Fast** | Runs quickly | **Specific** | The cause of a failure is obvious |
| **Writable** | Cheap to write next to the code it tests | **Predictive** | All passing means fit for production |
| **Readable** | A reader understands it | **Inspiring** | Passing builds confidence |

## Smells

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Refactoring breaks many tests | Tests pinned to private functions, internal state, or call order | Test through the public interface; delete the redundant fine-grained tests |
| Huge Arrange section | The unit has too many dependencies | Split its responsibilities; build test data with builders or factories |
| Mocks returning mocks | The code reaches through its collaborators | Tell, don't ask; introduce a role interface |
| Flaky tests | Real time, timers, network, shared state, animations | Inject the clock, fake timers, intercept the network, reset state per test |
| Slow suite | Too many tests at the end-to-end level, or heavy setup | Move each test to the cheapest level that gives confidence |
| Tests pass but bugs ship | Weak assertions, or tests that check the mocks | Assert the outcomes a caller sees; run mutation testing |
| Long stretches in red | Steps too big, or the wrong test order | Revert and pick a smaller test (ZOMBIES, [getting-to-green.md](getting-to-green.md)) |
| Snapshots updated without reading | Snapshots as the default assertion | Targeted assertions; snapshots only for small, stable outputs |
| Coverage chased as a goal | Tests written to touch lines | Coverage is a flashlight: an uncovered line is a question, and 100% is not a target |

## Test doubles

| Double | What it is |
| --- | --- |
| **Dummy** | Passed around to satisfy a signature, never used |
| **Stub** | Returns canned answers |
| **Spy** | A stub that also records how it was called |
| **Mock** | Pre-programmed with the calls it expects to receive |
| **Fake** | A working, simplified implementation, such as an in-memory store |

Classicist tests verify state and survive refactoring; mockist tests verify the messages sent to collaborators, which discovers interfaces but couples tests to call structure. Doubles at the boundaries take the best of both:

- **Wrap what you don't own.** Put a third-party API (an HTTP client, a storage service, a platform SDK) behind a thin adapter you own, double the adapter, and cover the adapter itself with a few integration tests.
- **Prefer fakes for stateful dependencies.** An in-memory store is reusable and encodes no call order.
- **Mock roles, not objects.** A mock is a design tool for discovering the interface a collaborator should have.
- **Listen to the tests.** Needing many mocks, or mocking a value object, signals a design problem.
- **Intercept HTTP at the network layer** (a request interceptor, a local stub server) rather than stubbing your own HTTP wrapper in every test.

```ts
// A port you own
export interface CredentialStore {
  getAll(): Promise<Credential[]>;
  save(c: Credential): Promise<void>;
}

// The fake for tests: real behavior, no I/O
export class InMemoryCredentialStore implements CredentialStore {
  private items: Credential[] = [];
  async getAll() { return [...this.items]; }
  async save(c: Credential) { this.items.push(c); }
}

// The production adapter, covered by a few integration tests only
export class SecureStorageCredentialStore implements CredentialStore { /* ... */ }
```

Nullables, production classes with an off switch for their I/O, are a mock-free alternative at scale.

## Checking test strength

- **Mutation testing** changes the code and reruns the tests; a surviving mutant marks a weak test.
- **Property-based tests** generate hundreds of inputs against an invariant; suited to parsers, encoders, and date logic.

```ts
it('is never valid for an expiry in the past', () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 10 ** 10 }), (msAgo) => {
    const now = new Date('2026-11-12T10:00:00Z');
    expect(getCredentialStatus(new Date(now.getTime() - msAgo), now)).toBe('expired');
  }));
});
```
