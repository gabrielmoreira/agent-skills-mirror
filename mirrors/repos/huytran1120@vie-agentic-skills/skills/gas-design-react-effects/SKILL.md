---
name: gas-design-react-effects
description: Use for /gas-design-react-effects. Use when a component has useEffect calls for derived data, event logic, or syncing state, and you need to remove the ones that should not exist.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Effects only for leaving React

An Effect synchronizes a component with something outside React: a socket, a DOM API, a third-party widget, a subscription. Everything else is usually render logic or an event handler.

## Decide per Effect

| The Effect does | Replace with |
|---|---|
| Computes a value from props or state | A variable in render, or `useMemo` if measured as slow |
| Resets state when a prop changes | A `key` on the component |
| Runs logic because the user clicked | The click handler |
| Fetches data | A framework loader, Server Component, or a query library |
| Notifies the parent of a change | Call the parent callback in the same handler |
| Subscribes to an external store | `useSyncExternalStore` |

## Example

```tsx
// Before: an extra render and a stale frame
const [visible, setVisible] = useState<Todo[]>([]);
useEffect(() => setVisible(todos.filter(t => !t.done)), [todos]);

// After
const visible = todos.filter(t => !t.done);
```

```tsx
// Reset all state for a new user with a key, not an Effect
<Profile key={userId} userId={userId} />
```

## When an Effect is right

- Always return a cleanup that undoes the setup (unsubscribe, abort, disconnect).
- In development, Strict Mode runs setup, cleanup, setup. If that breaks something, the cleanup is wrong.
- For fetches inside Effects, guard against races with an `ignore` flag or `AbortController`.

## Pitfalls

- Suppressing the dependency linter instead of fixing the dependency.
- Chains of Effects that set state that triggers another Effect.
- Objects or functions created during render listed as dependencies, which re-run the Effect every render.

## Checklist

- [ ] Every remaining Effect talks to a system outside React
- [ ] Every Effect has a cleanup or a reason it needs none
- [ ] No `eslint-disable` on hook dependencies
- [ ] Data fetches handle races and unmount

## Sources

- React docs, You Might Not Need an Effect: https://react.dev/learn/you-might-not-need-an-effect
- React docs, Synchronizing with Effects: https://react.dev/learn/synchronizing-with-effects
