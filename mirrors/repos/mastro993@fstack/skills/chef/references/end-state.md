# End state

Build what you would build from scratch had the requirement been there from the start, and reach it directly: every caller moved, every reference updated, no bridging code left behind.

- Read the touched files and their callers until you can say how the design works and why. Then ask what you would build from scratch with this requirement. That answer decides the types, where each rule lives, and what the old design no longer needs.
- Converge on it. In a rewrite planned in steps, say which checks may be red between which steps; planned breakage is fine when scoped and reversible. Run the checks on the area you touch after each step, and end with everything green.
- When a new internal API replaces an old one, move every caller (tests, scripts, docs, examples), keeping what the old API did for it (defaults, input cleanup, error mapping) in the new API or the caller. Delete the old API last, in the same change, with no alias, wrapper, re-export, or deprecation shim. With more than a couple of callers, build a lever (see build-the-lever.md).
- Propagate to every reference: types, call sites, rationale comments, README tables, examples, and docs.
- When something outside the repo relies on what you would change (a published package, a public endpoint, a CLI, a file format another program reads), ask the user before breaking it, with the cost of each option and your recommendation first. With no one to answer, keep outside callers working and say so.
- Callers rely on what the code does, not only on what its docs promise: the order of results, which error comes back, a field that is always set, a log line a script greps for. Before changing any of these, search for the callers that read it, and list each one you change in the reply.

**Test:** a reader of the final code can't tell which requirement came last. A search for the old API's name finds nothing, no adapter or dual path exists only to bridge two steps, and no doc describes the old shape, and every caller that read a changed behavior is named.
