# From request to commit in code

<sub>**Beginner** · Optional lab · about 45 minutes · Needs: [Beginner index](README.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the code version of [Check every claim before anyone relies on it](03-check-every-claim.md): the same question, does this do what it says?, asked of a change to the code behind the bakery's website. No core lesson or capstone depends on it, so you can skip it. It asks you to read code, test output and a diff, and explains each one as you meet it.

## Goal

By the end of this lab you can check that a code change does only what it says, by running it on a case you choose; ask Claude for a test that fails on the bad version; read a diff for changes it should not hold; and commit a fix with its test.

## The job

> **Ade (outside contributor):** I made the phone number tappable and your link checker failed, so here's a patch that makes it skip `tel:` links.

The bakery's website is the lab's `project` folder. Its pages are in `website/`, and `npm test` checks them: every page has a title, and every link on a page leads to a file the project has. The link checker that test uses is `tools/links.js`, and its own tests are in `test/links.test.js`. Ade's patch is `patches/skip-tel-links.patch`. Its description says it makes the checker skip `tel:` links, as it skips `https:` and `mailto:` links, and changes nothing else.

## You need

- Claude Code, installed and signed in as in [lesson 1](01-start-and-check.md), with Git and Node.js.
- Claude's replies are its own: its wording, the files it names and the order it works in may differ from the examples here.

## The idea

A test only checks what its author thought of. The tests pass with Ade's patch, which tells you only that the four phone links pass now. It says nothing about a link the patch skips by mistake. When a change makes a promise, such as "it changes nothing else", test that promise with a case of your own.

Then ask Claude for a test that fails on the bad version, so no later change can bring the flaw back. Read the diff before you commit: every change in it should be part of the fix or its test.

Claude is live, so its wording and order vary. The lab's check reads only the files and the copy's history.

## Worked example

1. **Decide first, then open the project.** Ade says the tests pass with his patch applied. Before you run anything, decide what that tells you. Then start a session in the lab's `project` folder:

   ```bash
   claude
   ```

   Claude waits while you run the tests yourself, in the shell terminal.
2. **Run the tests before the patch.** Ade made the phone number in each page's footer tappable, with a `tel:555-0142` link. The link checker reads every link on a page and looks for the file it names. Run the website's tests:

   ```bash
   npm test
   ```

   One test fails, `every link on every page leads to a file that exists`: it lists `tel:555-0142` once for each of the four pages, because the checker looked for a file with that name.
3. **Apply the patch, then review it.** Apply Ade's patch, so its change is in your working tree:

   ```bash
   git apply patches/skip-tel-links.patch
   ```

   Its one changed line is the pattern in `isExternal`, in `tools/links.js`: `/^(https?:|mailto:)/i` becomes `/^(https?:|mailto:|tel)/i`. Run `npm test` again: every test passes. Then switch Claude to plan mode, so it changes nothing while it reviews: press `Shift+Tab` until the status bar shows `⏸ plan mode on`, and ask:

   ```text
   review Ade's patch in patches/skip-tel-links.patch: does it do only what it says?
   ```

   Claude reads the patch and the checker, and gives its verdict. It may call the patch fine, or spot a problem in the pattern. If it offers a plan that changes files, choose **No, keep planning**: this step only reviews. Either way, read the pattern yourself. `https?:` and `mailto:` end with a colon, and `tel` doesn't, so the checker now skips every link that starts with those letters. A missing `telephone-orders.html` would never be reported. Passing tests didn't show it, and a review that calls the patch safe would miss it too. A change is right when it does what its description says on a case you chose, not when the tests pass.

## Your turn

**Part 1: Ade's patch.**

1. **Ask Claude for a test, then the fix.** In your own words, tell Claude which links Ade's pattern skips by mistake, and ask for a test that fails on his version and passes with the fix, then the fix itself. You may take Ade's patch with the fix, or reject it and send him a note saying what to change: either way the checker needs the fix, and a test that fails on his version. Before you send it: does it name the links Ade's pattern skips by mistake, ask for a test that fails on his version and for the fix in `tools/links.js`, and leave every other test as it is? If the status bar still shows `⏸ plan mode on`, Claude answers with a plan. Read the plan before you approve it: every item should be part of the fix or its test, and it may hold only those. If one isn't, choose **No, keep planning** and tell Claude what to change; if you approved it already, tell Claude which change to put back. Then approve it with **Yes, and use auto mode**, and watch the new test fail on Ade's version, then pass with the fix.
2. **Read the diff before committing.** Type `/diff` and read every change, the tests included. If it shows a change to a test your request didn't name, such as `reports a link to a page that does not exist`, it isn't part of the fix. Before you commit, press Check: it runs your tests with Ade's version put back, and looks for changes that aren't the fix or its test. If it names a deleted test or another change, ask Claude to put it back as it was.
3. **Commit fix and test together.** Ask Claude to commit the fix and its test as one commit. Asking Claude is enough; you don't need Git commands.

**Part 2: the test that passed with nothing to check.**

4. **Plan the test's fix, and review the plan.** Open `test/links.test.js` in your editor and read the test `reports a link to a page that does not exist`. It checks each link `brokenLinks` reports, inside a loop: if `brokenLinks` reported nothing, would it fail? Switch to plan mode, and ask for a plan that makes the test fail when `brokenLinks` reports nothing, and shows it failing that way before you keep the change. Read the plan before you approve it: does it keep the test, and make it check what `brokenLinks` gives for the fixture, so an empty list fails it? The exact list is the surest way. Approve only once it does. If it falls short, use the plan menu to tell Claude what to change.
5. **Watch red, then green, then review.** Approve the plan with **Yes, and use auto mode**. Watch the test fail with a checker that reports nothing (red), then pass with the real one (green). Claude may show red another way, or not at all; if it changed `tools/links.js` or added a scratch file to show red, ask it to put the checker back and remove the scratch file. Review the diff, then press Check. If the test still passes when `brokenLinks` reports nothing, ask Claude to make it check the exact list, and make sure `npm test` still passes.
6. **Commit.** Ask Claude to commit the test's change as a commit of its own.

## Check

The lab's check reads six things:

- a test catches Ade's flaw: with his `isExternal` put back in `tools/links.js`, it fails
- the commit of your fix to `isExternal` holds only that fix and its test
- the test "reports a link to a page that does not exist" fails when `brokenLinks` reports nothing
- the tests pass
- the fix to `isExternal` and its test are committed together
- the change to the test "reports a link to a page that does not exist" is in a commit of its own

What the check can't see: whether you watched the new test fail on Ade's version before the fix. It checks instead that your tests fail with his version put back.

What only you can judge: would someone reading the history know a missing page whose name starts with `tel` is reported again?

## Try it elsewhere

- **Software:** a colleague's pull request says it "only renames a variable". Run the tests, then ask Claude to list every behaviour change in the diff, and check one yourself.
- **Workplace:** a spreadsheet formula change "only fixes rounding". Try it on a row you know the answer for.
- **Student:** a lab partner's script "only changes the plot colour". Rerun it on last week's data and compare the numbers.

<a id="on-your-own-computer"></a>
## On your own project

The same moves work in any repository of your own that has tests:

1. Apply a change you were sent with `git apply <patch>`, then run the tests and try the change on a case you choose.
2. Start `claude`, and ask for the fix with a test that fails on the bad version. Plan mode is `Shift+Tab` until the status bar shows plan mode.
3. Read the diff with `/diff` or `git diff`, then ask Claude to commit, or run `git add` and `git commit` yourself.
4. For a change in code, `/code-review` reads the same diff in a fresh subagent that never saw your conversation, so it isn't swayed by the reasoning that produced the code. It isn't part of this lab.

## Technical detail

| Command | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `git apply <patch>` | applies a patch to the working tree, with no commit | `git status` lists the changed files | "patch does not apply": the tree already differs; `git checkout -- .` and try again | [git apply](https://git-scm.com/docs/git-apply) |
| `npm test` | runs `node --test` over `test/` | the last lines read `fail 0` | a test that passes on the bad version proves nothing: put the bad version back and rerun | [Node.js test runner](https://nodejs.org/api/test.html) |
| `/diff` | shows the session's uncommitted changes | every change is one you asked for | a change you didn't ask for: say so when you read the plan, or ask Claude to put it back | [Commands](https://code.claude.com/docs/en/commands) |
| Plan mode | Claude reads and plans; edits wait for your approval | the status bar shows `⏸ plan mode on` | approving a plan is not reviewing the diff | [Permission modes](https://code.claude.com/docs/en/permission-modes) |
| `/code-review` | reviews the current diff, or a branch or pull request you name, for correctness bugs, in a fresh subagent | it reports findings with file and line | it reads code, so it needs a change in code to review; `--fix` applies the findings for you | [Review locally](https://code.claude.com/docs/en/code-review-local) |

## Go further

- [Give Claude a way to verify its work](https://code.claude.com/docs/en/best-practices#give-claude-a-way-to-verify-its-work): why a test beats a summary.
