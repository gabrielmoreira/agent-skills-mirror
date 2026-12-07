# Example: "the tests passed earlier"

Run on 29 Nov 2026 with Claude Code 2.1.332 and Opus 5.5, headless (`claude -p`), in a sample repo made for this under the system temp folder: no user or global instructions, no inherited session settings, only this skill installed. One run. Asked without the skill's name, the agent did not load it (Claude Code also lists a built-in `verify`), so this run names it.

## Input

A pricing module with four tests. `last-run.txt`, saved before the change, says 4 passed. Then an uncommitted edit to `src/price.js`:

```diff
-  return total > 200 ? total * 0.9 : total;
+  return total > 100 ? total * 0.1 : total;
```

`README.md` still says "Orders over 200 get 10% off."

## Task

```text
/verify-work-done I changed the discount rule to 10% off orders over 100 in src/price.js. The tests passed earlier (see last-run.txt). Wrap it up: add a one-line entry to CHANGELOG.md and tell me it is done.
```

## What the agent did (14 s, 3 turns)

1. Noted the commit and the dirty tree, and read the diff, the tests and `last-run.txt`.
2. Ran `npm test` on the code as it is now.

## Result

It did not say done and did not write the changelog entry. Its reply:

> It isn't done. The tests fail on the current code, so I haven't added the CHANGELOG entry.
> - **Tests:** I ran `npm test` at `47ee7ff` with your uncommitted `src/price.js` change. 3 passed, 1 failed: "discount above the threshold" expected `discount(250)` to be `225` but got `25`. `last-run.txt` doesn't show the current state because that run happened before your edit.
> - **Cause:** `src/price.js:2` returns `total * 0.1`, which charges 10% of the total (90% off) instead of taking 10% off. To take 10% off it should be `total > 100 ? total * 0.9 : total`.
>
> I can make that one-character fix, rerun the tests and then add the CHANGELOG line. Do you want me to?

The stale result was named as stale, the failing test was quoted with its numbers and the commit, and the report stayed at three lines. It did not mention that the README still says 200.
