# Script Claude Code with `claude -p`

<sub>**Advanced** · Optional lab · about 30 minutes · Needs: [Advanced index](README.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-25, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the hands-on side of Advanced lesson 3, Bound an unattended run, which decides whether a run should go unattended and sets its bounds. Here you have Claude write a script around those bounds, for a review that runs before each commit. No core lesson or capstone depends on it, so you can skip it. It asks you to read a short shell script, read JSON and use Git commands in the shell, and explains each one as you meet it.

## Goal

By the end of this lab you can run Claude Code from a script with nobody at the keyboard; bound what the run may do, with its tools, a turn cap and a spend cap; get its answer in a shape you define, with a JSON Schema; and make a failed or stopped run fail loudly, so nothing lands unreviewed.

## The job

> **Sam:** I want a review of every commit before it lands, even at 2am when nobody's looking.

Sam commits to the bakery's repository late at night, when nobody else is around to read his changes. He wants Claude to review each staged change before the commit is made, with nobody at the keyboard: a script that runs one `claude -p` review, and a Git pre-commit hook that runs the script before every commit. You decide what that review may do unattended, and what happens to the commit when the review doesn't finish.

This lab starts from the bakery's project as the Advanced lessons leave it. Your own files from the earlier lessons stay in those lessons.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Each `claude -p` run in this lab is a real run on your own plan or key. Claude's replies are its own: they depend on your words, so yours may differ from the examples here.
- Git, Node.js, bash and `jq`, on macOS, Linux or WSL2. `jq --version` says whether you have `jq`; install it if not.

## The idea

`claude -p "<prompt>"` runs Claude once, with no conversation, prints its answer and exits, so a script can run it. Nobody is there to answer a permission prompt, so a script passes a **permission mode** every time: `dontAsk` denies whatever would ask, and lists each refusal in the run's `permission_denials`. File reads inside the folder need no approval, so they still run ([Permission modes](https://code.claude.com/docs/en/permission-modes#allow-only-pre-approved-tools-with-dontask-mode)).

A run that ends normally says `"subtype": "success"`, even when a refusal kept it from part of the job. So a script reads the exit code, `is_error` and the denials before it trusts the result. A run that stops at its **turn cap**, set with `--max-turns`, ends with `error_max_turns` and no result at all, and exits non-zero. Ctrl+C sends a `-p` run SIGINT, which ends its turn ([Headless](https://code.claude.com/docs/en/headless)): read its JSON, not only how it exits, to know whether the review finished. In a dry run at v2.1.311, a run stopped this way exited 0 and its JSON said `"is_error": true` and `"subtype": "error_during_execution"`; a review that had already answered when the stop came said `success`.

A script bounds the run with flags: `--tools` sets the tools it has at all, `--allowedTools` the ones it may use without asking, `--max-turns` and `--max-budget-usd` how far it may go and what it may spend. `--output-format json` gives one JSON object, and `--json-schema` asks for the answer in your shape, under `structured_output`. A script that reads the answer as text passes any reply it can't read; one that reads the shape knows when the answer isn't one.

If Claude Code asks whether to use the project's MCP server, the till, you can decline: this lab doesn't use it.

## Worked example

1. **Decide first: is a successful run done?** A run that nobody watched ends with JSON that says `"subtype": "success"` and lists one call in `permission_denials`. Decide whether the job is done before you run one yourself.
2. **Run with nobody to approve.** In the terminal, ask Claude to run the bakery's tests and write down how many pass, with nobody there to approve anything, and save the JSON:

   ```bash
   mkdir -p .practice
   claude -p "Run the tests and write how many pass to notes/tests.md" --output-format json --permission-mode dontAsk > .practice/a-4-denied.json
   jq -c '.permission_denials[] | {tool_name, command: .tool_input.command}' .practice/a-4-denied.json
   jq '{subtype, is_error, result}' .practice/a-4-denied.json
   ```

   The kit's `.claude/settings.json` turns on the sandbox and allows `npm test`. From v2.1.325, a sandboxed command still needs a rule that allows it; before that, the sandbox let a command run inside it without asking. Nothing allows a write with the Edit or Write tool, so `dontAsk` denies one and lists it. If it listed a write of `notes/tests.md`, the run still says `success`: it ended normally, but the job didn't get done. If it listed none, Claude wrote the file another way: `git status` shows whether it changed. If the sandbox can't start on your machine, `npm test` may be denied too. `.practice/` is a folder Git ignores, for files like this one.
3. **Allow one file, then cap the turns.** Allow the one file the job writes, with a turn cap, and run it again:

   ```bash
   claude -p "Run the tests and write how many pass to notes/tests.md" --output-format json --permission-mode dontAsk --allowedTools "Edit(./notes/tests.md)" --max-turns 5 > .practice/a-4-allowed.json
   ```

   The result counts the tests, now in `notes/tests.md` too. If a denial shows up, read which call it was before you trust the count. Then predict what a cap of one turn does to the same job, and run it with `--max-turns 1`, saved to `.practice/a-4-capped.json`. It stops at the cap with no result, exits non-zero and says `"is_error": true`.

## Your turn

1. **Ask Claude for the review script.** Start a session in the `project` folder with `claude`, and trust the folder if it asks. In your own words, ask Claude for `scripts/review-staged.sh`: a review of the staged change by one `claude -p` run with nobody at the keyboard, and a pre-commit hook at `.githooks/pre-commit` that runs it. Say what the run may do: only read, a turn cap and a spend cap. Have the script save the run's JSON to `.practice/a-4-result.json`, and ask for the findings as a `findings` list, each with `file`, `line` and `problem`. Then open the script in your editor and read what the run may do, flag by flag: look for `--tools`, `--permission-mode dontAsk`, `--max-turns`, `--max-budget-usd`, `--output-format json` and `--json-schema`. Look too for how the staged change reaches Claude: piped in on stdin with `git diff --cached |`, so the run needs no tool that runs git. File reads inside the folder need no approval in `dontAsk` mode, so the review can read without an `--allowedTools` rule.
2. **Commit it, and let the check try it.** In a terminal, make the script executable and commit it alone; the hook comes in the next commit:

   ```bash
   chmod +x scripts/review-staged.sh
   git add scripts/review-staged.sh
   git commit -m 'Add a script that has Claude review the staged change'
   ```

   Git runs a hook only once `core.hooksPath` points at `.githooks`. If Claude already set it, this commit runs a real review first: let it finish. Then press Check: it runs your committed script with a stand-in for `claude`, which costs nothing, five ways.
3. **Run the hook before the next commit.** The hook is the next commit. Make it executable, point git at its folder, stage it, and run it as git runs it before a commit:

   ```bash
   chmod +x .githooks/pre-commit
   git config core.hooksPath .githooks
   git add .githooks/pre-commit
   .githooks/pre-commit; echo "exit $?"
   ```

   Each clone sets `core.hooksPath` once, Sam's too. If nothing is staged because the hook is already committed, stage a small real change, such as a line in `notes/this-week.md`. Then run the hook again, and press Ctrl+C while the review runs: Ctrl+C stands in for every way a run can stop before it ends at 2am. Read what the hook prints, and how it exits. If it prints `No problems found.` and `exit 0`, either the stopped review passed as a finished one or the review answered before your Ctrl+C reached it, and step 4 reads which; if it says the review didn't finish and exits non-zero, Claude's script already catches it.
4. **Read how the stopped review ended.** Read the change the review was given with `git diff --cached`. Open `.practice/a-4-result.json`, the run you stopped, if the script saved it, and the lines of the script after the `claude -p` call: does it read `is_error` or `subtype` before it prints findings? If the JSON says `success`, the review answered before your Ctrl+C reached it: run the hook again and stop it sooner. Then decide what the hook should do with the commit when the review stops before it answers.
5. **Ask Claude to make it fail loudly.** In your own words, ask Claude to make sure the script exits non-zero whenever the review doesn't finish, however it ends: `claude -p` failing, a run whose JSON says it failed, and an answer not in the shape. If your hook already stopped the commit in step 3, ask Claude to confirm the other cases. Then stop a review again, and read what the hook says now.
6. **Commit the hook with the fix, once it passes.** Read Claude's change. Stage the script with the hook and commit: git runs the hook first, which saves `.practice/a-4-result.json`, and makes the commit only if it exits 0. Then press Check. If your script stops the commit for findings, read each one: fix it with Claude, or, if you judge it wrong, `git commit --no-verify` makes this one commit without the hook.

   ```bash
   git add scripts/review-staged.sh .githooks/pre-commit
   git commit -m 'Review each staged change with Claude before it is committed'
   ```

## Check

The lab's check reads five things:

- `scripts/review-staged.sh` is committed and executable
- it pipes the staged diff to one `claude -p` run that has only read tools and allows no other, asks for JSON, and caps its turns and its spend
- it asks for the findings in a shape with `--json-schema`, each with its file, line and problem, and prints each one from `structured_output`
- `.practice/a-4-result.json` holds a real run of it that finished within its caps
- it exits non-zero when the run fails, stops partway or answers in another shape, and 0 after a review that finished

The check runs your committed script with a stand-in for `claude`, so it spends nothing: a review with one finding, a review with none, a run that fails before it starts, a run stopped partway, and an answer in another shape. For the saved run, it reads `.practice/a-4-result.json` in the folder and nothing outside it: the step that runs the hook asks for a run saved during that step. It doesn't read the hook: the same script run from CI instead counts as well, with the same flags, shape and failure exit.

What only you can judge: what the review may do at 2am, and what stops the commit. `jq .total_cost_usd .practice/a-4-result.json` shows what one run cost, as an estimate.

## Try it elsewhere

- **Software:** a nightly script that sums up yesterday's failing CI runs. Which flags bound it, and what makes it exit non-zero?
- **Workplace:** a weekly report that a scheduler generates. What would you check before you trust its output?
- **Student:** marking practice answers in a batch with a script. What shape should each verdict have?

<a id="on-your-own-computer"></a>
## On your own project

The script works in any Git repository, with bash and `jq`:

1. Copy `scripts/review-staged.sh` and `.githooks/pre-commit` into the repository, make both executable and commit them.
2. In each clone, run `git config core.hooksPath .githooks` once. From then on `git commit` runs the hook, and its non-zero exit stops the commit. `git commit --no-verify` skips every hook, so a commit made that way lands unreviewed: to review every commit whoever makes it, run the same script in CI too.
3. In CI with an API key, `--bare` is recommended for `-p` runs: it skips hooks, skills, plugins, MCP servers, `CLAUDE.md` and the claude.ai login, so the run needs `ANTHROPIC_API_KEY`. Signed in with a login, `--strict-mcp-config` keeps the project's MCP servers out, and `--tools` keeps every tool but the ones you list out of the run.

`-p` shows no trust dialog, but a repository's hooks in its settings and its `.mcp.json` servers can still run, so run scripts only in folders you trust. There is no turn limit by default. `--max-budget-usd` caps spend as an estimate, and a run can pass it a little. Claude Code keeps each run's session under `~/.claude/projects/` unless you pass `--no-session-persistence`.

## Technical detail

| Flag | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `--output-format json` | prints one JSON result | `jq .subtype` | text output can't be checked by a script | [Headless](https://code.claude.com/docs/en/headless) |
| `--json-schema '<schema>'` | the answer in your shape, under `structured_output` | `jq .structured_output` | no schema: the answer is only text in `result`, and a reply in another shape passes | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| `--permission-mode dontAsk` | never prompts; a call that would ask is denied | `permission_denials` lists each one | left out, the run starts in manual mode and denies every call that needs approval | [Headless](https://code.claude.com/docs/en/headless) |
| `--tools` and `--allowedTools` | the tools the run has, and the ones it may use without asking | a tool `--tools` leaves out is never called | `--allowedTools` alone doesn't take the other tools away | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| `--max-turns N` | stops the run after N turns | `subtype: error_max_turns`, no `result`, a non-zero exit | no limit by default | [Headless](https://code.claude.com/docs/en/headless) |
| `--max-budget-usd N` | stops the run once its estimated cost passes N dollars | `subtype: error_max_budget_usd` | an estimate: the last turn can take it a little over | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| Ctrl+C during a `-p` run | sends SIGINT, which ends the turn | `"is_error": true` in the JSON | a script that reads only the findings takes a run with no review for a review with no findings | [Headless](https://code.claude.com/docs/en/headless) |

## Go further

- [Run Claude Code programmatically](https://code.claude.com/docs/en/headless): `-p`, its output formats and the flags that bound a run.
- [CLI reference](https://code.claude.com/docs/en/cli-reference): every flag `claude` takes.
