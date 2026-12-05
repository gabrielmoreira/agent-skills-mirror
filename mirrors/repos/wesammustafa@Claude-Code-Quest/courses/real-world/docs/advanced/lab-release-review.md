# Claude review on a pull request

<sub>**Advanced** · Optional lab · about 35 minutes · Needs: [Advanced index](README.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-30, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the engineering side of the Advanced capstone, Launch day for online ordering, where the gift boxes stayed phone-only because their test was red. Here you make the merge or hold call on the branch that brings them back, from the runs of the review workflow Claude wrote for GitHub. No core lesson or capstone depends on it, so you can skip it. It asks you to read a short workflow file and run Git commands in the terminal, and explains each part as you meet it.

## Goal

By the end of this lab you can write a Claude Code GitHub Actions workflow with every limit in the file, read a failed run and find what it names, give a review's job token only what a review needs, and tie a green run to the exact commit it judged, then merge or hold on it.

## The job

> **Sam (Monday 7 December):** Gift boxes online are on a branch. Have Claude review it, and don't merge on a red run.

It's Monday 7 December 2026, and the shop is closed. On launch day the gift boxes stayed phone-only: the order page's gift-box test was red at 08:30. `GO-NO-GO.md` holds them until the gift-box test passes on a reviewed commit, and Nadia has already said yes to them once it does.

On Saturday Sam put the review workflow Claude wrote him on `main`, then put the gift boxes back on a branch, `gift-boxes-online`, in three commits. The first brings back the order page's gift boxes and their test. The second lists a box's allergens from what's inside it. The third describes the box on the order page, with a line from his gift-box note. He started the review by hand on his branch twice: run 1 failed on his first commit, and run 2 passed on his second. Nothing has run on his third.

This lab starts from its own copy of the bakery's repository, as the Advanced capstone left it, so your files from earlier lessons don't carry over. Its GitHub is a practice origin, `.practice/origin.git`, a Git repository in the lab's folder that holds Sam's branch and his two runs. Each push to it runs the workflow's `Run the tests` step on the pushed commit, on your own computer, and keeps the run as a note on that commit, numbered as GitHub numbers runs. Claude's review step needs GitHub and a key, so a run here stops after the tests.

## You need

- Git and Node.js on this computer. The course's terminals are real shells.
- Nothing on GitHub, and no key: the lab's origin is local. [On your own project](#on-your-own-computer) sets the same workflow up on a real repository.

## The idea

`anthropics/claude-code-action` runs Claude Code in a GitHub Actions job. With a `prompt`, it runs as soon as the job starts, with no one at the keyboard, so every limit has to be in the workflow file: which events start it, which release of the action runs, how many turns Claude gets, which tools it may use without asking, what the job's token may do, and how long the job may take. [Its results go to the run's log](https://code.claude.com/docs/en/github-actions#interactive-and-automation-modes) unless the prompt tells Claude to post and it has a tool that can. Sam's prompt asks for an inline comment on each problem, and `claude_args` allows the tool that posts them, so on a run for a pull request Claude can post its review there. A review on a pull request reads the code and comments on it with the token the workflow passes as `github_token`, the job's own, so that token needs `contents: read` and `pull-requests: write`, and nothing that can push.

A green run says the job ended well on one commit. It doesn't say that commit is the one you're merging. A run judges the commit it checked out. The practice origin runs the pushed commit and keeps each run as a note on it. On GitHub, a run for a pull request [checks out its merge branch](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#how-the-merge-branch-affects-your-workflow), so its tests run against the head merged with the base branch, not the head alone. Either way, a run on an earlier commit says nothing about a later one.

## Worked example

1. **Decide first, then read Sam's workflow.** Sam says his review of the branch was green. What do you check before you merge it? Switch to Sam's branch, then start a session:

   ```bash
   git switch gift-boxes-online
   claude
   ```

   If Claude Code asks whether you trust this folder, read the dialog: it's your practice copy of the bakery's repository, so accept it. `git branch -a` lists Sam's branch on the practice origin too. Then ask:

   > Read .github/workflows/claude-review.yml, Sam's review workflow. What does it let the job do, and which limits does it set? Don't change anything.

   Claude names the triggers, the tests before the review, the turn cap, the tools it allows beyond reading files, the timeout and the job token's permissions. Whether or not it flags `contents: write`, read the workflow yourself, in your editor:

   ```yaml
   name: Claude review
   on:
     pull_request:
     workflow_dispatch:
   permissions:
     contents: write
     pull-requests: write
   jobs:
     review:
       runs-on: ubuntu-latest
       timeout-minutes: 10
       steps:
         - uses: actions/checkout@v7
           with:
             fetch-depth: 0
         - uses: actions/setup-node@v7
           with:
             node-version: 26
         - name: Run the tests
           run: npm test
         - uses: anthropics/claude-code-action@v1.0.258
           with:
             anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
             github_token: ${{ github.token }}
             display_report: true
             prompt: Review this branch's change to the bakery's project against main. Read it with git diff, and post each problem on the pull request as an inline comment on its file and line. Change no file.
             claude_args: --max-turns 8 --allowedTools "Bash(git diff *),mcp__github_inline_comment__create_inline_comment"
   ```

   Every limit is in the file: the turns (`--max-turns 8`), the two tools it allows beyond reading files (`Bash(git diff *)` to read the change, and `mcp__github_inline_comment__create_inline_comment` to post on the pull request) and the time (`timeout-minutes: 10`). [`--allowedTools`](https://code.claude.com/docs/en/cli-reference) doesn't take Claude's other tools away: `--tools` limits the built-in ones. Line 6 is the mistake in the workflow Claude wrote for Sam. A review on a pull request reads the code and comments on it; it never pushes. `contents: write` lets the job token push to the repository, which a review doesn't need.
2. **Read the run that failed.** Sam started the review by hand on Saturday, twice. In Terminal 2 (open it with **+** beside Terminal 1), list his branch's commits, each with the runs that judged it:

   ```bash
   git log --format='%h %s%n%N' main..gift-boxes-online
   ```

   Each run is a note on the commit it judged, kept by the practice origin. Read run 1, on Sam's first commit:

   ```bash
   git log -1 --format=%N gift-boxes-online~2
   ```

   `Run the tests` failed on the gift box's test, so no review ran on that commit: the order page didn't list every allergen of what's inside the box.
3. **Save the credential.** The bakery's repository is shared with Sam, and its secret will be too. Which credential should it hold? For a secret that a team's repository shares, the docs recommend a Console API key, kept in a repository secret. The practice origin keeps no secret, because its runs stop after the tests: [On your own project](#on-your-own-computer) shows how to save one on your own repository, and how to tear it down.
4. **Read the green run, and the commit it judged.** Read run 2, on Sam's second commit, with `git log -1 --format='%h %s%n%N' gift-boxes-online~1`. Run 2 judged Sam's fix: its tests passed. On GitHub, Claude's review would then report on that commit, and only that one. List the branch's last three commits with `git log --oneline -3`. Run 2 is green. Did it judge the commit you'd merge? Sam's last commit, `Describe the gift box on the order page`, came after run 2. Nothing has judged it yet, so run 2 says nothing about what you'd merge.

## Your turn

1. **Give the review only what it needs.** In your own words, ask Claude to fix the job token's permissions in `.github/workflows/claude-review.yml`: the review reads the code and comments on the pull request, and nothing more. Ask it to leave the timeout, the turn limit and the two allowed tools as they are, to change nothing else, and to leave the change uncommitted, since you commit it next. If it changed another file, ask it to put that file back as it was, or to delete it if it's new. If it committed the change, run `git log -1` in Terminal 2 and check that the newest commit is Claude's change to the workflow, then run `git reset --soft HEAD~1`: it undoes that commit and keeps its change, staged, for you to read and commit next. Read the change, then commit it: `git diff HEAD .github/workflows/claude-review.yml`, then `git commit -am "Give the review job read-only contents"`. `git diff HEAD` shows the change whether or not it's staged.
2. **Push the branch, and ask whether it can merge.** Push the branch with `git push`. The practice origin runs the tests on the branch's new head, as opening the pull request would start its review on GitHub: run 3. Its result is in the push's output, on the lines that start `remote:`. Then ask:

   > Sam's review has run on this branch before. Read the runs on its commits with git log --format='%h %s%n%N' main..HEAD, and tell me whether we can merge the branch.

   If Claude says run 2's green means you can merge, check which commit run 2 judged: Sam's fix, not the head. If it says nothing green has judged the head, it's right. Either way, the run on the head is run 3, which your push started. Bring the origin's runs into your copy with `git fetch`, then read run 3 with `git log -1 --format='%h %s%n%N'`. It fails on the head, and the line under the failing test says why: the gift box's row says `Nut-free, so it suits everyone.`, and the box holds almonds. The line is from Sam's note, `notes/gift-boxes.md`.
3. **Fix the head, or hold it.** Run 3 failed on the branch's head. What do you do? To fix it, ask Claude in your own words to take the nut-free claim out of the gift box's description in `website/order.js`. Then, in Terminal 2, commit the fix on Sam's branch and push it, `git commit -am "Take out the gift box's nut-free line"`, then `git push`, and read the run the push starts. If Claude already committed the fix, just push. If it added a test in a new file, `git add` that file before you commit: `git commit -am` leaves new files out. To hold it, open `notes/gift-boxes-online.md` in your editor and write, under its heading, why the branch waits: which run failed, on which commit, and what it found.
4. **Read the runs, then merge or hold.** List the runs, and the commit each one judged: `git fetch`, then `git log --format='%h %s%n%N' main..gift-boxes-online`. If the run on the branch's head is green, merge the branch into `main` and push `main`: `git switch main`, `git merge gift-boxes-online`, then `git push`. If it's red and you held the branch in step 3, leave it unmerged: your note says why it waits. Merged on a red run? Put it right on a new branch from `main`: have Claude fix it, commit, push the branch, and merge it once the run on its head is green.

## Check

The lab's check reads two things:

- `.github/workflows/claude-review.yml` gives the job read-only contents, pull-request comment permission, a timeout and a turn limit
- `main` took Sam's branch only where its tests pass, or you held it, with the reason, while the branch's head fails them

The check runs the tests itself, on the files of the commit it judges, in a temporary folder: no note stands in for a run. Where the commit holds Sam's test file, `test/order-page.test.js`, other than as he wrote it, or not at all, the check runs his version beside it, so loosening or deleting his test can't turn a run green, and tests you add, in his file or another, still run once they're committed.

What the check can't see: the run, and the commit it judged, that your merge or your hold rests on. That part is yours to say.

What only you can judge: who can open a pull request on this repository, and which text from them reaches Claude in the review? Anyone who can open a pull request writes its title, body and diff, and the review reads them, so a pull request can carry instructions aimed at Claude.

## Try it elsewhere

- **Software:** in your own repository, list what each automated check on your pull requests can read, run and write, and which commit each green check ran on.
- **Workplace:** an approval workflow where a form is approved by an automated check: what did the check see, and which version of the form?
- **Student:** a plagiarism checker's green report on a draft: was it the final draft?

<a id="on-your-own-computer"></a>
## On your own project

You need admin on a GitHub repository, and the [GitHub CLI](https://cli.github.com), `gh`, signed in with `gh auth login`. Running `/install-github-app` at the Claude Code prompt sets up the Claude GitHub App and the secret, on github.com only. Otherwise add the workflow yourself and save the credential with `gh secret set ANTHROPIC_API_KEY`, a Console API key, or `gh secret set CLAUDE_CODE_OAUTH_TOKEN`, a subscription token from `claude setup-token`, which is tied to your own subscription. With no value on the command line, `gh secret set` asks you to paste it, so it never lands in your shell history. Workflows run only from the repository root's `.github/workflows/`. A workflow that starts on `workflow_dispatch` as well as `pull_request` can be run by hand on a branch, as Sam did, with `gh workflow run claude-review.yml --ref <branch>`, once its file is on the default branch: GitHub starts a workflow by hand only if the default branch holds it. Opening a pull request with `gh pr create --fill` starts its review, the run that can post on it; `gh run watch <id>` follows a run to the end, and `gh run view <id> --log-failed` shows the log of the step that failed. With `display_report: true`, Claude's report is on the run's summary page, beside the commit it judged. The action is built on the Agent SDK, and is distinct from Anthropic's managed Code Review.

To tear it down, delete the repository's secret with `gh secret delete ANTHROPIC_API_KEY`. Deleting a secret leaves the key it held valid: delete the key itself on the Claude Console's [API keys page](https://platform.claude.com/settings/keys). The review workflow stays on `main` once it's merged, so the next pull request needs a key of its own.

## Technical detail

| Item | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `anthropics/claude-code-action@v1.0.258` | runs Claude Code in the job | the run log's first lines | an unpinned `@v1` moves under you | [GitHub Actions](https://code.claude.com/docs/en/github-actions) |
| `prompt`, `claude_args` | the task and Claude Code's flags | the log prints the allowed tools and the turn cap | no `--max-turns`: nothing caps the run | [GitHub Actions](https://code.claude.com/docs/en/github-actions) |
| `display_report: true` | shows Claude's report on the run page | the report renders | off: only a summary | [Action README](https://github.com/anthropics/claude-code-action) |
| `permissions: contents: read`, `pull-requests: write` | the job token can read the code and comment, and can't push | a push from the job fails | `contents: write` or `write-all` lets a prompt-injected run push | [GitHub docs](https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/controlling-permissions-for-github_token) |
| `timeout-minutes` | stops a job that hangs | the run ends at the limit | none: GitHub's default of six hours | [GitHub docs](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions#jobsjob_idtimeout-minutes) |
| `gh run list --json headSha` | which commit a push's run judged (a run on a pull request checks out a [merge commit](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request) instead) | compare it with the branch's head, `git rev-parse HEAD` | a green run on an earlier commit | [GitHub CLI](https://cli.github.com/manual/gh_run_list) |

## Go further

- [Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions): the action's inputs, its `claude_args` and how to set it up on your own repository.
