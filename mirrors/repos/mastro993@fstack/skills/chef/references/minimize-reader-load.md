# Minimize reader load

Reader load is the work a new reader does to understand the code: the layers between a question and its answer, the hidden or mutable state they must hold in their head, and the places a single decision is spread across. Cut all three.

- Collapse layers that only forward: a wrapper with one caller, an adapter with one implementation, a pass-through method. Inline them.
- Shrink the scope of state: a return value over a mutation, a local over a field, a field over module state, module state over a global. Derive a value instead of keeping a copy in sync.
- Make each decision once. When a choice (a mode, an output format, an environment, a feature switch) affects several places, make it where the input arrives and pass the result in as a plain value: a function, an enum, a config object. The places that use it act on that value instead of asking the question again.
- Name an invariant once, at the boundary, instead of rechecking it in every consumer.
- Write it the way the codebase already does. Before adding code, read the project's instruction files and the code and tests beside it, and follow their naming, error handling, file layout, and test style. Where the instructions and the code disagree, the instructions win. A new pattern replaces the old one everywhere it applies, or it waits.
- Clear the leftovers: debug output, commented-out code, unused imports and variables.

**Test:** for each value the diff touches, a new reader answers "where does this come from?" and "what can change it?" in under 30 seconds, by reading one place. A search for each decision (the flag name, the mode string) finds it read in one place. The new code uses the same names, error handling, and test layout as the code beside it.
