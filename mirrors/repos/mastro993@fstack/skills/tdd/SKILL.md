---
name: tdd
description: Use when the user asks for TDD, test-first, red-green-refactor, or tests alongside a change.
compatibility: Needs the project's test runner.
---

# Test-driven development

Change a system's behavior in small, verified steps: write a **test list**, then take its items one at a time through **red → green → refactor**. The session leaves everything that worked still working, the new behavior working, and the code ready for the next change.

Wear **two hats**, one at a time: red → green adds behavior, refactor changes structure.

## Steps

1. **Ground.** Find the commands for the fast suite and the full suite, and run both once: the **baseline**. Note each test already red or flaky, so you never mistake it for your own red. Read the tests that cover the code you'll change, wherever the repo keeps them: their location, naming, and helpers are the pattern yours follow. Done when the baseline is recorded and you know where your tests go.

2. **Write the test list**: behaviors a caller would notice, leaving implementation design to green and refactor. Order them by **ZOMBIES**:

   - **Zero, One, Many**: empty or missing input, a single item, several.
   - **Boundaries**: each rule's exact edge (expires exactly now, exactly 30 days left) and one step past it.
   - **Interface**: how callers invoke the behavior, decided while writing the first tests.
   - **Exceptions**: invalid input, failing collaborators (a timeout, corrupt storage).
   - **Simple** scenarios first, with simple solutions.

   Add the existing behaviors the change must keep, each with the test that already covers it; only an uncovered one needs a new test. For a bug, the first item is the test that would have caught it. A calling skill's checklist is the list. Before the list, follow the branch that fits:

   - The code around the change has no tests: read [references/legacy-code.md](references/legacy-code.md) and pin its current behavior first.
   - The change is a feature crossing layers, or a UI: read [references/outside-in.md](references/outside-in.md) and start from the acceptance test.

   A behavior the requirement leaves open is the user's to decide: ask about all of them in one round, your recommendation first. When a calling skill already settled them, use its answers; with no one to answer, take your recommendation and report it as an assumption. Done when every rule in the requirement has its cases, every boundary has a case on each side, and the list sits where you track the session's work.

3. **Red.** Write exactly one test, for the next item. Start where the answer is trivially known (often Zero), then take the item that teaches you something and that you are confident you can pass.

   - Name it after the behavior, in domain words: `returns expired when expiry equals now`.
   - Write it backwards: the assertion, then the call, then the setup the call needs.
   - Call the API you wish existed. The compile error is the first red: stub the API until the test compiles.
   - Write the expected value by hand, from the requirement.

   Run it and watch it fail **for the right reason**: its assertion fails, not an import, typo, or setup error. A new test that passes at once proves nothing yet. Drop it when an existing test already covers the behavior; keep it when it pins a decision, such as which side of a boundary a value falls on, after breaking the code on purpose (flip `<=` to `<`) to watch it go red, then restoring the code. Where the requirement changes what an existing test asserts, updating that test is this item's red. Done when you have seen this test fail on its assertion.

4. **Green.** Make the smallest change that passes, by one of:

   - **Fake It**: return the constant the test expects, then turn constants into variables as later tests demand.
   - **Triangulate**: add a second example that forces the general code, when you don't yet see the abstraction.
   - **Obvious Implementation**: type the real code when it is obvious; at the first surprising red, drop back to smaller steps.

   Hard-coded values and duplication may stand until the refactor. Run the whole fast suite, not only the new test; an acceptance test still open under outside-in runs on its own command. A new case you notice goes on the list, not into the code. When green takes more than a couple of attempts, revert to the last green and write a smaller test first. When choosing the step is hard, read [references/getting-to-green.md](references/getting-to-green.md). Done when the whole fast suite is green.

5. **Refactor**, on green only. Remove duplication between test and code (a hard-coded expected value in the code is duplication), improve names, extract functions, simplify conditionals. Refactor the tests you wrote or changed too: merge tests that check the same behavior, turn rows of examples into one table-driven test. Tests you didn't touch keep their shape. Run the suite after each micro-step. A change that needs new behavior is a new test on the list. Refactor as far as the next test needs: duplication is a hint, not a command. Done when the suite is green, no duplication remains between test and code, and each name states its intent.

6. **Repeat** from step 3 until the list is empty and your fear about the behavior has turned into boredom. Then run the full suite. Done when the list is empty, each test you wrote or changed passes the checks under Good tests, and the full suite matches the baseline with your tests added, all green.

7. **Report** the behaviors now covered; which new tests failed first and which passed as soon as written, with how you saw each of those fail; each existing test you changed or dropped with its reason; the assumptions you made; the list items you deferred; and the baseline failures you left as they were.

Commit as the calling skill or the user directs. With no direction, commit only when asked, keeping behavior changes and refactorings in separate commits.

## Honest tests

The tests are the specification, and green comes only from changing the code. Keep every assertion, expected value, and test as written, all of them running; finish with no skip or focus marker of your own. An expected value changes only when the requirement does: the user says so, or the issue you implement does. Copying the code's actual output into the expectation destroys the independent check that gives the test its value.

## Good tests

The trigger for a new test is a new behavior, not a new function or class. Each test you leave behind:

- **Failed first** for the right reason (step 3).
- **Goes through the public interface** of a module (a function, class, UI component, endpoint, command, use case), so a pure refactoring of the internals leaves it green. When renaming a private helper or splitting a module would break it, rewrite it through the interface.
- **Reads as a specification**: its name says the behavior to a newcomer, and the runner's output reads like a spec.
- **Fails specifically**: one behavior per test (it may take several assertions), with matchers whose failure message names what broke.
- **Is deterministic**: the clock, randomness, and network are injected; timers are faked; shared state resets per test. Inject the clock through a seam private to the module (package-private, `internal`, Rust's `pub(crate)`, or the test module itself), so the public API gains nothing only tests use. Time moves by setting that clock, never with `sleep`.

Shape each as **Arrange, Act, Assert**: only the setup this behavior needs, one action, then the assertions. Use real objects inside the domain and **doubles at the boundaries** (network, storage, clock, OS and platform APIs). Wrap a third-party API in a thin adapter you own and double the adapter. Needing many doubles is design feedback, not a testing problem. When a test needs a double, feels wrong, or smells (brittle, slow, flaky, huge setup), read [references/test-design.md](references/test-design.md).
