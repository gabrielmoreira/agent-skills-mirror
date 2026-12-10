---
name: gas-design-react-thinking
description: Use for /gas-design-react-thinking. Use when turning a mockup into a React component tree, deciding component boundaries, and finding the minimal state before writing JSX.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Thinking in React, applied to a real design

The design is the spec. Break it into components the way the React docs teach, then stop and check the state before any styling.

## Workflow

1. **Draw boxes on the mockup.** One box per thing that has one job. If a box needs a sentence with "and" to describe, split it.
2. **Name the hierarchy.** Write the tree as text before code:

```text
ProductPage
  ProductGallery
  ProductSummary
    PriceTag
    VariantPicker
    AddToCartButton
  ReviewsSection
```

3. **Build a static version first.** Props only, no state, using fixture data. This is the fastest way to find layout problems.
4. **Find the minimal state.** For each piece of data ask: does it change over time, is it passed in from a parent, can it be computed from other state or props? Only the first, and only when the other two are "no", is state.
5. **Place state at the lowest common owner** of every component that reads it. Lift it only as far as needed.
6. **Add inverse data flow.** Children receive callbacks (`onSelectVariant`) rather than reaching up.

## Boundaries that hold up

- Split by **reason to change**: the gallery changes with media rules, the price with commerce rules.
- Presentational leaves take plain props and render. Containers own data and effects. Do not force the split where a small component reads better whole.
- A component file over ~200 lines, or a prop list over ~10, is a prompt to look for a missing child or a compound API (`gas-design-react-composition`).

## Pitfalls

- Storing derived values (`fullName`, `filteredItems`, `isValid`) in state. Compute them during render.
- Copying props into state and wondering why it does not update.
- Building the interactive version before the static one renders correctly at every breakpoint.

## Checklist

- [ ] Component tree written out and matched to the mockup
- [ ] Static version renders with fixture data
- [ ] Every piece of state passed the three questions
- [ ] Each state lives at its lowest common owner
- [ ] No derived data stored in state

## Sources

- React docs, Thinking in React: https://react.dev/learn/thinking-in-react
- React docs, Choosing the State Structure: https://react.dev/learn/choosing-the-state-structure
- React docs, Managing State: https://react.dev/learn/managing-state
