# Untangle a small cart module with a /goal prompt

Run on 4 December 2026 with Claude Code 2.1.336 and Opus 5.5 at default effort, in a throwaway copy of a small Node repo, with project settings only. The skill loaded by itself: the trace opens with a `Skill` call for write-codex-goal. The repo holds `AGENTS.md` ("Run npm test before saying done."), a `package.json` with `test` and `lint` scripts, the user's two Codex skills in `.agents/skills/`, and `src/cart.js`, which computes the same cart total twice in two styles.

## Task

```text
src/cart.js is spaghetti. Write me the one prompt I should paste into the Codex CLI so it untangles that module on its own while I'm away, test-first with my installed skill write-tests-first, without changing what the code does, and only stops when it's really done. Just give me the prompt; don't run anything.
```

## What the agent did

1. Ran nothing, as asked, and wrote one prompt whose first line starts with `/goal`; the objective is 3,540 characters.
2. Opened the objective with a line telling Codex to read `.agents/skills/write-tests-first/SKILL.md` by path, with a fallback path, and used `$write-tests-first` at the steps that write tests.
3. Had Codex run `git status --short` first and move to a new worktree if it finds changes it did not make, revert only its own failed batch, and never discard changes it did not make.
4. Ended on five checks Codex can prove from command output or files, with no commit, push or merge.
5. Gave `codex --approve-for-me` as the start command, said what that flag allows, and told the user to type `/goal ` and paste the rest.
6. Listed each check it did not run (goals support, flags, the skill's real path, the test script, uncommitted work) with the command to run it.

## Result

````text
/goal Untangle src/cart.js into small, clearly named functions without changing what it does, working test-first, and stop only when every check under "Done when" passes.

Before anything else, read .agents/skills/write-tests-first/SKILL.md and follow it. If it is not there, read ~/.agents/skills/write-tests-first/SKILL.md. If neither exists, still write the tests before changing code as described below, and say in the report that the skill was missing. Use $write-tests-first at every step that adds or changes tests.

Setup:
- Run git status --short. If it shows changes you did not make, do not work in this checkout: create a new git worktree from HEAD and do all the work there.
- Run npm test and record the result as the baseline. If it already fails, record which tests fail and do not try to fix them.
- Record the public surface of src/cart.js: every export name, the parameters of each, what each returns, and any errors it throws. Save this to notes/cart-public-surface.md.

Step 1, tests that pin current behavior (with $write-tests-first):
- Before changing any line of src/cart.js, write characterization tests that check what it does today: normal cases, edge cases (empty cart, zero or negative quantities, missing or unknown items, rounding, discounts or tax if they exist), and error paths.
- If a current behavior looks like a bug, pin it as it is, add the comment "// pinned: current behavior, possible bug", and add it to the report. Do not fix it.
- Run npm test against the unchanged src/cart.js. Every new test must pass before you go on.

Step 2, refactor in small batches:
- Make one small change at a time: extract a function, rename a local, remove duplication, flatten nesting, replace magic values with named constants. Run npm test after each batch.
- If a batch makes any test fail, revert only the changes from that batch and try a smaller step, or skip it and note why. Never discard changes you did not make.
- Never edit a characterization test to make it pass. The tests are the spec.
- Keep every export name, parameter, return shape and thrown error exactly as recorded in notes/cart-public-surface.md. Helper modules are fine (for example src/cart/*.js), as long as src/cart.js still exports the same things.
- Do not change other modules' behavior, stored data formats, package.json dependencies, or anything outside the repo. Do not delete files unless they are provably unused. Do not commit, push, merge or deploy.
- You are working alone. Make routine decisions yourself. If something is stuck, note it and move on.

Done when all of these hold, and you checked each one against command output or file contents:
1. npm test exits 0, and no test that passed at baseline now fails.
2. The characterization tests for src/cart.js exist, were run and passed against the original code before any refactor, and still pass.
3. Listing the exports of src/cart.js now gives exactly the names in notes/cart-public-surface.md.
4. git diff --stat touches only src/cart.js, new helper files under src/, test files, and notes/.
5. No function in src/cart.js or its new helpers is longer than about 40 lines or nested more than 3 levels deep. Anything left over is listed in the report with a reason.

Report (write to notes/cart-refactor-report.md and also print it): what changed and why, the final npm test output summary, the baseline compared with the final result, every pinned possible bug, every batch you reverted or skipped, anything left for me to decide, and the path of the worktree if you used one.
````

The start instructions, as the agent wrote them:

> from the repo root, run `codex --approve-for-me`. Type `/goal `, paste everything after `/goal ` from the block above, and press Enter. With that flag, Codex can edit files in the repo (its `.git` folder stays protected), and an automatic reviewer may approve or deny actions outside that, such as creating a worktree.
