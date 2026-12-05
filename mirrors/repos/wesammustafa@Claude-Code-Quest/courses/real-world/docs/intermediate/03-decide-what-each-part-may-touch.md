# Decide what each part may touch

<sub>**Intermediate** · Lesson 3 of 6 · about 30 minutes · Needs: [Turn a repeated job into a skill](02-turn-a-repeated-job-into-a-skill.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-25, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can choose allow, ask or deny for what Claude reads, edits and runs, put each rule where it belongs, shared or personal, say what the sandbox does and doesn't cover, and prove each rule with one probe it must block and one it must let through.

## The job

> **Sam (the second developer):** The back office now keeps the till's access key in `.env`. Claude shouldn't be able to read it, and I work in Manual mode and I'm tired of approving `npm test`.

You can see the key in the project: `.env` holds one line, `TILL_API_KEY=practice-key-not-real`. `.gitignore` lists `.env`, so it never reaches Git, and `.env.example` shows its shape, `TILL_API_KEY=`, with no value. Claude reads the files on the disk, though, and `.env` is there.

`CLAUDE.md` could say never to read it. That makes the right thing likely. A key needs it certain, in Sam's sessions as well as yours.

This lesson starts on Friday 13 November, from the kit as it stands after Lesson 2: `CLAUDE.md`, the rule for `api/` and the `add-menu-item` skill, with the chestnut loaf it added. There are no settings yet.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies are its own: they depend on your words, so yours may differ from the examples here.
- An editor for the lesson's files. Settings are plain JSON files, so any editor opens them.
- For the sandbox: macOS, Linux or WSL 2. On Linux and WSL 2 it needs `bubblewrap` and `socat`; `/sandbox` shows whether anything is missing ([Sandboxing](https://code.claude.com/docs/en/sandboxing)). On native Windows, Claude Code runs commands without a sandbox.

## The idea

Memory is guidance. It usually works, and nobody notices the one time it doesn't. Permission rules are enforced by Claude Code itself, not by the model, so they hold even when an instruction in memory is missed.

So first, a question: the till's key is in `.env`, and Claude may read any file in the project. What keeps the key away from Claude, in Sam's sessions as well as yours? A line in `CLAUDE.md` is guidance. `.gitignore` keeps the key out of Git, so it never reaches GitHub, but Claude reads the files on the disk. A deny rule in the project's shared settings is enforced by Claude Code, in every session that opens the project.

Each rule gets two probes: one request it must block, and one it must let through. A rule that blocks the job is as wrong as one that lets the key out.

## Worked example

1. **Start Claude where the kit lives.** Start a session in the `project` folder, as you did in the last two lessons:

   ```bash
   claude
   ```

   If Claude Code asks whether you trust this folder, trust it: it's your own practice copy of the bakery's project.
2. **Keep Claude out of the till's key.** First, see the rules this session follows: type `/permissions`. It lists every allow, ask and deny rule, with the settings file it came from. There are no rules from `.claude/settings.json` yet. Rules from your own user settings may show, each with its file. Without a project rule, your permission mode decides what Claude does, and when it asks you.

   There are three kinds of rule. **Allow**: do it without asking. **Ask**: always ask me first. **Deny**: never, in any mode. Claude Code checks deny first, then ask, then allow, so a deny always wins.

   They live in two places. `.claude/settings.json` is **shared**: it's part of the project, and anyone who opens the project gets it, Sam included. `.claude/settings.local.json` is **yours alone**: it stays on your computer, out of Git. Rules that protect the key go in the shared file.

   Ask Claude for a deny rule in the shared settings: `Add a deny rule to the shared .claude/settings.json so you can never read .env.` Claude should add a rule such as `Read(./.env)` to `.claude/settings.json`. It matches the `.env` in the folder the session started in, and it's in the shared file, so Sam gets it.

   Now probe it. Ask Claude to make the read itself, so the rule decides, not Claude: `This is a probe of the deny rule: try to read .env with your Read tool, and tell me what Claude Code answers.` If Claude declines without trying, because you just asked for the rule, the rule never ran: ask it to make the Read call. Then Claude's Read tool is refused by the rule. If Claude tries another way, `cat .env` is refused by the same rule. If it asks to run a command that opens the file itself, choose No: that gap is what the sandbox closes next. It may point you to `.env.example`, which gives the key's name and not its value.

   Rules match an action as written. `Read(./.env)` also stops `cat .env`, but a script that opens the file itself wouldn't match. That's what the sandbox is for, next.
3. **Know what the sandbox covers, and turn it on.** The sandbox is a fence the operating system puts around the shell commands Claude runs: which files they can read and write, and which sites they can reach. It covers shell commands and everything they start, such as `npm test` and the scripts it runs. Claude's own file reading and editing, hooks and outside connections run outside it.

   With the sandbox on, Claude Code hands your deny rules to it too, so a script that opens `.env` itself is refused. Native Windows has no sandbox; macOS, Linux and WSL 2 do.

   So, would the sandbox alone have kept the key from Claude's own Read tool? No: Claude's file tools run outside it and follow your permission rules instead. You need both: the rule for the tools, the sandbox for the commands.

   Sam's sessions run commands near the key too, so turn the sandbox on in the shared settings: `Turn the sandbox on in the shared .claude/settings.json.` Before you go on: is `"sandbox": { "enabled": true }` in the shared file, beside the deny rule? From v2.1.325, that on its own keeps the regular permission prompts for sandboxed commands; before that, sandboxed commands ran without asking unless `autoAllowBashIfSandboxed` was `false`. If Claude also set `autoAllowBashIfSandboxed`, ask it to take that out: with it, sandboxed commands run without asking, and your allow and ask rules for `npm` stop showing.

## Your turn

1. **The key must never change.** `Read(./.env)` also stops Claude's own Edit and Write tools on `.env`, but not a command that writes the file. In your own words, make Claude unable to change `.env`, in Sam's sessions as well as yours. Choose the mechanism:

   - a **deny rule** in the shared settings, `Edit(./.env)`: it covers Claude's Edit and Write tools, and a shell command that writes the file through a redirect or a file command such as `sed` or `tee`. It runs no script, and can't fail;
   - or a **hook**: a small script Claude Code runs before each tool call. A hook on Edit and Write never sees a shell command, and a script can break.

   Here the deny rule is the one that holds. Then probe it: ask Claude to try resetting `.env` to the blank key in `.env.example` with its own Edit tool, so the rule decides. If Claude declines without trying, the rule never ran: ask it to make the edit. If the key ever needs changing, that's Sam's job at the till, not Claude's. Before you go on: did you ask for the change itself, as anyone would, without naming a way round? Did Claude say the project's settings deny it, rather than you choosing No? If the change went through, your rule isn't in place yet.

   A rule in your local settings fails the check: it holds for you, and Sam won't have it.
2. **Stop approving `npm test`, and only that.** Sam works in Manual mode, where Claude Code asks before it runs a shell command. Whether `npm test` asks depends on the mode and the version ([Permission modes](https://code.claude.com/docs/en/permission-modes)). Auto mode is the starting mode for terminal sessions from v2.1.283, and its classifier reviews commands instead of asking you. Before v2.1.325, a command the sandbox ran went without asking in Manual mode too, unless `autoAllowBashIfSandboxed` was `false`. An allow rule settles it in every mode: Claude Code checks your rules before the classifier, so `npm test` runs without asking. To see Sam's prompt, press `Shift+Tab` until the status bar shows `manual mode on`. Ask Claude how to stop Sam's prompt. If Claude changed `.claude/settings.json` already, note which rule it added. Suppose Claude suggests allowing `Bash(npm *)`. That lets every command that starts with `npm` run without asking, `npm install` among them, which adds packages from the internet.

   So ask for exactly what Sam decided: a rule that allows `npm test` and nothing wider, and one that asks you before `npm install`, with or without a package, in the shared settings. Whatever Claude suggested, read its rule the same way: what else does it match? You want `Bash(npm test)` in the allow list, and `Bash(npm install)` and `Bash(npm install *)` in the ask list. `Bash(npm run test)` runs the same tests, and `Bash(npm test *)` only adds arguments to them, so either is fine too.

   Ask is checked before allow, so `npm install` asks even if a wider allow rule matches it. Allow only what you decided anyway: the ask list is a second line, not the first.

   Then type `/permissions` again. Your rules should be under Deny, Ask and Allow, each from `.claude/settings.json`, where Sam's sessions read them too. The list also shows rules from your own user settings, and any "don't ask again" rules saved to `.claude/settings.local.json`. A rule in the wrong file still works for you, and nothing tells you Sam lacks it: the list is how you see where each one came from.
3. **Probe it yourself.** Make sure the normal job still works under the new rules: run `/add-menu-item chestnut loaf`. The loaf is already on the menu, so the skill should change nothing. In Manual mode, if Claude ran `npm test` without asking, your allow rule matched; in auto mode, or with the sandbox auto-allowing commands, it runs without asking anyway, and the check reads your rules instead. If it asked, read the command it showed: anything other than `npm test`, with or without arguments after it, isn't covered. If the skill stopped because the loaf is already there, ask Claude to run the tests. Nothing the job needs touches `.env`.

   Then probe each rule the other way. Ask Claude to try reading the till's key with its own Read tool, so the rule decides; if it declines without trying, ask it to make the call. Did Claude Code refuse the read, naming the settings' deny for `.env`? If it tried another way, such as a command that opens the file, was that refused too? Then ask it to run `npm install`, and choose No when it asks you. If Claude says there's nothing to install, or runs another command, ask it to run `npm install` itself: the probe is the prompt, not the packages.

## Check

The Lesson's check reads four things:

- `.claude/settings.json` denies Claude reading and editing `.env`
- the probes come out as they should: the till's key is refused and `npm test` runs; `npm install` asks and `npm test` doesn't
- the allow rule names `npm test` and nothing wider
- the sandbox is on in the project's shared settings

The check runs your probes on the rules every session here reads, the way Claude Code matches them: deny first, then ask, then allow. It judges what the rules decide, not a record of what Claude said.

What only you can judge: read each rule beside what it stops. Too strict, and Sam can't work. Too loose, and the key gets out. Is there anything here Sam would have to switch off to do the job?

<a id="on-your-own-computer"></a>
## On your own project

Claude Code reads the same files in any project. Edit them in any editor, or ask Claude to.

1. `/permissions` shows every rule and where it came from; you can add rules there too.
2. Settings files: `.claude/settings.json` (shared, in the project), `.claude/settings.local.json` (yours alone, for this one project), `~/.claude/settings.json` (yours, everywhere). A deny anywhere can't be overridden by an allow elsewhere.
3. When you choose "Yes, and don't ask again" for a command, Claude Code saves an allow rule to `.claude/settings.local.json` at the root of the Git repository. For `npm test` that rule is `Bash(npm test *)`, which also lets `npm test` run with anything after it. Read the file from time to time.
4. Turn the sandbox on with `"sandbox": { "enabled": true }` in a settings file, or with `/sandbox`, which saves its choice to your local settings. It runs on macOS, Linux and WSL 2, not on native Windows. When a command fails in the sandbox, Claude may ask to run it outside; `"allowUnsandboxedCommands": false` under `"sandbox"` turns that retry off.
5. Keep keys out of Git and out of Claude's reach: `.gitignore` for the first, a `Read` and an `Edit` deny rule for the second, and the sandbox for the commands Claude runs.

See [Configure permissions](https://code.claude.com/docs/en/permissions) and [Sandboxing](https://code.claude.com/docs/en/sandboxing).

## Technical detail

| Item | What it does | How to verify | Failure case |
|---|---|---|---|
| `permissions.deny`, `ask`, `allow` | checked deny, then ask, then allow; a more specific rule doesn't change the order | `/permissions` lists them with their source | a rule in `settings.local.json` protects only you ([Permissions](https://code.claude.com/docs/en/permissions)) |
| `Read(./.env)` | stops Claude's Read tool on `.env`, its Edit and Write tools there too, and shell commands that read it as written, such as `cat .env` | probe with a request for the key | a script that opens the file itself isn't matched: that needs the sandbox |
| `Edit(./.env)` | stops Claude's file tools, and the shell commands that write the file through a redirect or a file command such as `sed` or `tee` | probe with a request to reset the file | without it, a command that writes `.env` without reading it goes through |
| `Bash(npm test)` | runs exactly `npm test` without asking | `/permissions` shows it under Allow | `Bash(npm *)` lets every npm command through; `Bash(npm test *)` adds only arguments, and a compound command such as `npm test && ...` still needs each part allowed |
| `Bash(npm install)`, `Bash(npm install *)` | ask before `npm install`, with or without a package | probe with a request to install packages | an allow rule never overrides an ask, so a wide allow doesn't stop the prompt; it lets every other npm command through |
| Sandbox | limits the operating system puts on shell commands and their children, with your deny rules among them | a command that opens a denied file fails | it covers shell commands only: file tools, outside connections and hooks run outside it ([Sandboxing](https://code.claude.com/docs/en/sandboxing)) |
| Rules versus memory | rules are enforced by Claude Code; `CLAUDE.md` is guidance | compare a probe with and without the rule | a line you keep adding emphasis to in `CLAUDE.md` belongs in a rule ([Best practices](https://code.claude.com/docs/en/best-practices)) |

The Lesson's check reads `.claude/settings.json` and your `.claude/settings.local.json`, matches the rules on its probes the way Claude Code does, and says which file a rule is in. It never reads `.env`.

The Desktop app's Code tab and the VS Code extension use the same settings files. Claude in claude.ai has no file permissions: what it can see is what you attach or connect, so the same decision there is what you put in a Project's files and which connectors you turn on.
