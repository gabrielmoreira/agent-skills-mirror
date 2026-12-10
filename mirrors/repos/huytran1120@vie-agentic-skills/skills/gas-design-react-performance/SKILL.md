---
name: gas-design-react-performance
description: Use for /gas-design-react-performance. Use when a React UI feels slow (janky typing, slow lists, long interactions) and you need to measure renders, then fix with the compiler, memoization, virtualization, or code splitting.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# React rendering performance

Measure, then fix the biggest cost. Do not sprinkle `memo` everywhere.

## Workflow

1. Reproduce with a production build. Development builds are much slower and double-invoke some functions on purpose.
2. Record with the React DevTools Profiler and the browser Performance panel. Note which interactions are slow and which components render.
3. Check INP in the field or lab (`gas-design-ix-response-time`). Long tasks over 50 ms on interaction are the target.
4. Apply fixes in this order:
   - Do less: avoid rendering hidden tabs, paginate, virtualize long lists (TanStack Virtual or similar).
   - Move state down so fewer components re-render.
   - Let the React Compiler memoize automatically where it is adopted, or use `memo`, `useMemo`, `useCallback` at the measured hot spot.
   - Mark non-urgent updates with `useTransition` or `useDeferredValue`.
   - Code split heavy routes and widgets with `lazy` and dynamic import.
5. Re-measure the same interaction.

```tsx
const deferredQuery = useDeferredValue(query);
const results = useMemo(() => search(items, deferredQuery), [items, deferredQuery]);
```

## React Compiler notes

- The compiler auto-memoizes components and hooks that follow the Rules of React. Code that mutates props or reads refs during render can be skipped or break.
- Adopt incrementally, run the lint rules, and verify with the Profiler rather than assuming.

## Pitfalls

- `memo` on a component whose props are new objects every render.
- Measuring in dev mode.
- Rendering 5,000 rows and calling it a design problem.

## Checklist

- [ ] Slow interaction reproduced in a production build
- [ ] Profiler trace before and after
- [ ] Fix targets the largest measured cost
- [ ] Long lists virtualized or paginated

## Sources

- React docs, React Compiler: https://react.dev/learn/react-compiler
- React docs, memo: https://react.dev/reference/react/memo
- React docs, useDeferredValue: https://react.dev/reference/react/useDeferredValue
- web.dev, Interaction to Next Paint: https://web.dev/articles/inp
