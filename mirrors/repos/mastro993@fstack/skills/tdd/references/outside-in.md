# Outside-in features and UI

1. **Outer loop.** Write a failing acceptance test from the user's side, at the outermost layer the test runner can drive: a screen, an API endpoint, a CLI command, an end-to-end flow. It is the first item on the list and the last to go green: run it on its own command, apart from the fast suite, until the last inner loop.
2. **Inner loops.** Drive each piece the feature needs with fast unit tests, one red → green → refactor cycle at a time, until the acceptance test passes.
3. **Refactor** across the feature.

With no automated tests at all, start with a **walking skeleton**: the app starts, serves one screen or request, and one test passes. Ask before adding a test framework or CI.

## Where tests go

| Layer | How to test it |
| --- | --- |
| Domain logic | Unit tests, table-driven; property-based tests for invariants |
| State (stores, reducers, state machines) | Through its public interface: send actions or commands, assert on the resulting state, never on the internal steps |
| UI logic (view models, presenters, reusable UI helpers) | Through the component that uses it, or directly when it is shared across components |
| Components and screens | User-centric queries and events; double only the boundary (navigation, network) |
| Adapters (HTTP, storage, platform APIs) | Thin wrappers with a few integration tests; doubles everywhere else |
| Critical user journeys | A handful of end-to-end flows on the real app (device, browser, or deployed service), outside the inner loop |

## UI tests

- **Query what the user perceives**: by role and accessible name first, then label, then text.
- **Act as the user does**: the test library's highest-level interaction API, awaited.
- **Assert what the user sees**: on screen, enabled, disabled, the text shown. A snapshot only for a small, stable output.

```tsx
it('keeps Share disabled until the user gives consent', async () => {
  const user = userEvent.setup();
  render(<ConsentScreen requestedClaims={['given_name']} onShare={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'Share' })).toBeDisabled();

  await user.press(screen.getByRole('checkbox', { name: 'I agree to share these data' }));

  expect(screen.getByRole('button', { name: 'Share' })).toBeEnabled();
});
```
