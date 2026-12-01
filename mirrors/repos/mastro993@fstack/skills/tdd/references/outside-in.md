# Outside-in features and UI

How TDD scales from functions to features: the **double loop**.

1. **Outer loop.** Write a failing acceptance test that describes the feature from the user's side, at the outermost layer the test runner can drive: a screen, an API endpoint, a CLI command, or an end-to-end flow. It stays red across many inner loops, so run it on its own command, apart from the fast suite, until the last inner loop. Put it on the test list as the first item and the last to go green.
2. **Inner loops.** Drive each piece the feature needs (domain function, state store, handler, adapter) with fast unit tests, one red → green → refactor cycle at a time, until the acceptance test goes green.
3. **Refactor** across the feature. Done when the acceptance test passes and the code has been refactored.

On a project with no automated tests at all, start with a **walking skeleton**: the thinnest end-to-end slice the test runner can drive (the app starts, serves one screen or request, and one test passes). Adding a test framework or CI is the user's call: ask first.

## Where tests go

Static analysis (types, lints) is the base. For pure domain logic, lean on many fast unit tests (the test pyramid). For UI behavior, put most tests at the integration level, a component or screen with its real state and logic (the testing trophy): they give more confidence per test.

| Layer | How to test it |
| --- | --- |
| Domain logic | Unit tests, table-driven; property-based tests for invariants |
| State (stores, reducers, state machines) | Through its public interface: send actions or commands, assert on the resulting state, never on the internal steps |
| UI logic (view models, presenters, reusable UI helpers) | Through the component that uses it, or directly when it is shared across components |
| Components and screens | User-centric queries and events; double only the boundary (navigation, network) |
| Adapters (HTTP, storage, platform APIs) | Thin wrappers with a few integration tests; doubles everywhere else |
| Critical user journeys | A handful of end-to-end flows on the real app (device, browser, or deployed service), outside the inner loop |

## UI tests

The more a test resembles how the software is used, the more confidence it gives.

- **Query what the user perceives**: by role and accessible name first, then label, then text. Role queries also push the component to carry accessibility roles and labels.
- **Act as the user does**: drive the UI through the test library's highest-level interaction API, the one that emits the full event sequence of a real interaction, and wait for it to finish.
- **Assert what the user sees**: on screen, enabled, disabled, the text shown.
- **Keep assertions targeted**; a snapshot only for a small, stable output.

A React Native example:

```tsx
const setup = () => {
  const onShare = jest.fn();
  const user = userEvent.setup();
  render(<ConsentScreen requestedClaims={['given_name', 'birth_date']} onShare={onShare} />);
  return { onShare, user };
};

it('keeps Share disabled until the user gives consent', async () => {
  const { user } = setup();
  expect(screen.getByRole('button', { name: 'Share' })).toBeDisabled();

  await user.press(screen.getByRole('checkbox', { name: 'I agree to share these data' }));

  expect(screen.getByRole('button', { name: 'Share' })).toBeEnabled();
});

it('shares once after consent', async () => {
  const { user, onShare } = setup();
  await user.press(screen.getByRole('checkbox', { name: 'I agree to share these data' }));
  await user.press(screen.getByRole('button', { name: 'Share' }));
  expect(onShare).toHaveBeenCalledTimes(1);
});
```
