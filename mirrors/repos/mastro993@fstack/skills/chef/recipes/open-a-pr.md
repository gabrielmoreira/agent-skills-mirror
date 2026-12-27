# Open a PR

**Goal:** a pull request you are convinced is ready for review, then babysat.

1. Commit only the files of this change, on its own branch. One already open that only has to ship keeps its code and description: mark it ready and go to step 5.
2. Unless implement already reviewed it, run [**code-review**](../../code-review/SKILL.md) and fix what holds.
3. Run [**verify**](../../verify/SKILL.md) when users touch what changed and it hasn't been shown working.
4. Open it with [**pr-open**](../../pr-open/SKILL.md): ready when the checks pass and nothing is left to change, a draft until then. A draft the user asked for stays one.
5. Once ready, start [**pr-babysit**](../../pr-babysit/SKILL.md), with review rounds when the user asked to ship it.

**Reply:** the link, what review and verify found, and what is left to the user. For a draft, what is missing.
