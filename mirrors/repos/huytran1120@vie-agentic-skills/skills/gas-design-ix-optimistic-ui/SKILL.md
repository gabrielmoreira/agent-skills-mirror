---
name: gas-design-ix-optimistic-ui
description: Use for /gas-design-ix-optimistic-ui. Use when making actions feel instant by showing the expected result before the server confirms (likes, reorder, rename, send), with rollback and error messaging designed.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Optimistic UI

## When it fits

- The action succeeds almost always.
- The result is easy to show and easy to revert.
- Not for payments, irreversible deletes, or actions with complex server-side validation.

## Workflow

1. Apply the change locally at once.
2. Mark it as pending subtly (lower opacity, "Sending..." on a message).
3. Send the request.
4. On success, reconcile with the server result.
5. On failure, roll back and explain inline, with a retry.

```tsx
const [optimistic, addOptimistic] = useOptimistic(messages, (state, m: Msg) => [...state, { ...m, pending: true }]);

async function send(formData: FormData) {
  const msg = { id: crypto.randomUUID(), text: String(formData.get('text')) };
  addOptimistic(msg);
  await sendMessage(msg); // on error, React reverts optimistic state when the action settles
}
```

With TanStack Query, use `onMutate` to update the cache, keep a snapshot, and restore it in `onError`.

## Pitfalls

- Silent rollback: the item just disappears.
- Optimistic UI on actions that often fail validation.

## Checklist

- [ ] Action qualifies (high success, reversible)
- [ ] Pending state visible
- [ ] Rollback plus explanation on failure

## Sources

- React docs, useOptimistic: https://react.dev/reference/react/useOptimistic
- TanStack Query overview: https://tanstack.com/query/latest/docs/framework/react/overview
