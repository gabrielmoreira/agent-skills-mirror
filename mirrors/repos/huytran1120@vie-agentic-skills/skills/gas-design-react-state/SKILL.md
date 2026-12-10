---
name: gas-design-react-state
description: Use for /gas-design-react-state. Use when choosing where UI state lives (local, lifted, context, URL, server cache, or an external store) and how to shape it so screens stay predictable.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# State architecture

Most bugs in design-heavy apps come from state in the wrong place or in the wrong shape.

## Pick the home by kind

| Kind of state | Home |
|---|---|
| Server data (lists, records) | A server cache: framework loaders, Server Components, or TanStack Query |
| Shareable view state (filters, tab, page, sort) | The URL search params |
| Form drafts | The form (uncontrolled inputs, form library, or `useActionState`) |
| Ephemeral UI (open, hover, focused) | Local `useState` in the component that owns it |
| Cross-tree app settings (theme, locale, auth user) | Context with a narrow value |
| High-frequency shared client state | A small external store via `useSyncExternalStore` or a library |

## Shape rules from the React docs

- Group state that always changes together.
- Avoid contradictions: one `status: 'idle' | 'sending' | 'sent'` beats `isSending` plus `isSent`.
- Avoid redundancy and duplication: store `selectedId`, not a copy of the selected object.
- Avoid deep nesting: normalize by id.

```tsx
type Status = { kind: 'idle' } | { kind: 'saving' } | { kind: 'error'; message: string };
const [status, setStatus] = useState<Status>({ kind: 'idle' });
```

## Context without re-render storms

- Split contexts by update frequency (theme rarely, cursor position often).
- Memoize the provided value or let the React Compiler do it.
- Do not put server data in context to "avoid prop drilling". Use the cache.

## Pitfalls

- Mirroring server data into local state and then fighting stale copies.
- Filters that vanish on refresh because they were not in the URL.
- One giant global store that every component subscribes to.

## Checklist

- [ ] Each state item has a named home from the table
- [ ] Shareable view state survives reload and can be linked
- [ ] Status modeled as a union, not parallel booleans
- [ ] No duplicated objects in state

## Sources

- React docs, Choosing the State Structure: https://react.dev/learn/choosing-the-state-structure
- React docs, Passing Data Deeply with Context: https://react.dev/learn/passing-data-deeply-with-context
- TanStack Query overview: https://tanstack.com/query/latest/docs/framework/react/overview
