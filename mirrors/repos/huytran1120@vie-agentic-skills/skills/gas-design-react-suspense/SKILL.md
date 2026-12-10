---
name: gas-design-react-suspense
description: Use for /gas-design-react-suspense. Use when designing loading states with Suspense, streaming, and skeletons so pages reveal in a deliberate order instead of popping in.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Suspense as a loading-state design tool

A Suspense boundary is a design decision: it says which parts of the screen appear together.

## Workflow

1. List the regions of the page and their data dependencies.
2. Decide the **reveal order** with the designer: shell first, primary content second, secondary panels last.
3. Put one `<Suspense>` around each group that should appear together. Nest boundaries for progressive reveal.
4. Make each `fallback` a skeleton with the same size as the final content (`gas-design-ix-skeletons`), so nothing shifts.
5. Use transitions for navigations so already-visible content is not replaced by a fallback (`gas-design-react-transitions`).

```tsx
<Suspense fallback={<HeaderSkeleton />}>
  <Header />
  <Suspense fallback={<FeedSkeleton />}>
    <Feed />
    <Suspense fallback={<SidebarSkeleton />}>
      <Sidebar />
    </Suspense>
  </Suspense>
</Suspense>
```

## Rules

- Only Suspense-enabled data sources trigger boundaries: framework data fetching, `use` with a cached Promise, `lazy`. Fetching in an Effect does not.
- Too many boundaries feel like popcorn. Too few make the page wait for its slowest part. Group by meaning.
- Pair Suspense with an error boundary at the same level so a failed region shows a recoverable message.

## Pitfalls

- Fallbacks that are a centered spinner the size of a button for a full-width table.
- A fresh Promise created every render passed to `use`, which suspends forever.
- Hiding already-shown content behind a fallback during a filter change instead of using a transition.

## Checklist

- [ ] Reveal order agreed and expressed as nested boundaries
- [ ] Every fallback matches the final layout size
- [ ] Error boundary next to each meaningful Suspense boundary
- [ ] Navigations wrapped in transitions

## Sources

- React docs, Suspense: https://react.dev/reference/react/Suspense
- React docs, error boundaries: https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
