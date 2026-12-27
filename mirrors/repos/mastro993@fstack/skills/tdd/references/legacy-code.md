# Code without tests

1. **Pin current behavior with characterization tests** on the paths your change touches: call the code, observe, and assert exactly that, even where it looks wrong. Name a suspected bug in your report, and fix it only as its own list item with the user's go-ahead. A snapshot suits a complex output, but not a whole UI tree.
2. **Find a seam**, a place where behavior can change without editing in place (a parameter, an injected module, a function you pass in), and use it to break the dependencies that keep the code out of a test.
3. **Add the new behavior** test-first, as one of:
   - **Sprout**: a new function or class, called from the legacy code.
   - **Wrap**: rename the old function, and create one under the old name that calls it and adds the new behavior.
