# Code without tests

Legacy code is code without tests. Before changing it, give it a safety net, then add the new behavior test-first.

1. **Pin current behavior with characterization tests.** Call the code, observe what it does, and assert exactly that, even where it looks wrong. A behavior that looks like a bug stays pinned; name it in your report, and fix it only as its own list item with the user's go-ahead. Done when the paths your change touches are pinned and green.
2. **Find a seam**: a place where behavior can change without editing in place, such as a parameter, an injected module, or a function you pass in. Use it to break the dependencies that keep the code out of a test (the clock, the network, a global).
3. **Add the new behavior** in one of two shapes:
   - **Sprout**: write the new behavior test-first in a new function or class, then call it from the legacy code.
   - **Wrap**: rename the old function, create a new one under the old name that calls it and adds the new behavior, and drive the new one test-first.

**Approval or snapshot tests** capture a complex output quickly, which suits characterization. Treat snapshots of whole UI trees with suspicion: they are brittle, and nobody reads them when they change.
