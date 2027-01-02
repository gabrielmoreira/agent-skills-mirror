# Release test gate

A release is ready to ship when every line below is true. Record each with evidence.

1. **Type check clean** on the release branch.
2. **Full test suite green** on the release branch, once, with counts. Any failure is triaged before the gate passes.
3. **Flaky tests handled.** Any failure that passes alone is in the flaky-test register with an owner. It does not block
   unless it covers the changed code.
4. **Build passes** with the production configuration.
5. **Migrations reviewed** and approved by their owner, if any.
6. **Proof plans written** for every feature in the release.
7. **After deploy:** confirm traffic actually moved to the new deployment (the domain points at it, the version endpoint
   shows the new commit). Then run the proof plans.
8. **Ready-to-mark list updated** with each verified feature.

Every automated line above must have a recorded red proof (see `gate-design.md`). A 200 status alone never passes
line 7: check the page content too.

A gate that passes only some lines is a NO-GO. Say which lines failed and who owns each.
