---
name: gas-design-react-transitions
description: Use for /gas-design-react-transitions. Use when typing, tab switches, or navigations feel blocked and you need useTransition and useDeferredValue to keep the UI responsive while heavy updates render.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Concurrent UI: transitions and deferred values

React can interrupt a non-urgent render to handle typing or clicks. You tell it which updates are non-urgent.

## When to use which

| Situation | Tool |
|---|---|
| You own the state update (tab switch, filter click, navigation) | `startTransition` from `useTransition` |
| You receive a fast-changing value and render something heavy from it | `useDeferredValue` |
| An async action with pending UI | `useTransition` with an async function, or form actions |

```tsx
const [isPending, startTransition] = useTransition();

function selectTab(next: string) {
  startTransition(() => setTab(next));
}

<TabButton onClick={() => selectTab('posts')} />
<div style={{ opacity: isPending ? 0.6 : 1 }}>{tab === 'posts' ? <Posts /> : <About />}</div>
```

```tsx
const deferred = useDeferredValue(query);
const isStale = query !== deferred;
<input value={query} onChange={e => setQuery(e.target.value)} />
<div style={{ opacity: isStale ? 0.6 : 1 }}><Results query={deferred} /></div>
```

## Design guidance

- Show a subtle pending cue (dim, inline spinner) instead of replacing content with a skeleton.
- Text inputs must stay urgent. Never wrap the input's own `setState` in a transition.
- Transitions keep Suspense from hiding already-visible content.

## Pitfalls

- Expecting transitions to make a slow render faster. They make it interruptible. Fix the render cost too (`gas-design-react-performance`).
- No pending feedback, so the click seems ignored.

## Checklist

- [ ] Input updates urgent, heavy renders deferred
- [ ] Pending state visible within ~100 ms
- [ ] Already-shown content not replaced by fallbacks on navigation

## Sources

- React docs, useTransition: https://react.dev/reference/react/useTransition
- React docs, useDeferredValue: https://react.dev/reference/react/useDeferredValue
