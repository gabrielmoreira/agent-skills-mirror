# Agent apps

100x is skill folders plus one command line tool, so it runs in any app that loads `SKILL.md` folders and can run shell commands. Three things differ per app. How a skill is called, where models are listed, and how the judge starts. Model ids are whatever the app or tool accepts, so write the ones its own list shows and never carry ids between apps.

## Contents

- [Calling a skill and where it is installed](#calling-a-skill-and-where-it-is-installed)
- [In Cursor every helper starts through the SDK](#in-cursor-every-helper-starts-through-the-sdk)
- [How many helpers](#how-many-helpers)
- [Waiting for a judge or a child](#waiting-for-a-judge-or-a-child)
- [When the app asks again after the run is closed](#when-the-app-asks-again-after-the-run-is-closed)
- [Where the models come from](#where-the-models-come-from)
- [Reading a thread's context use](#reading-a-threads-context-use)
- [Choosing a judge on your own](#choosing-a-judge-on-your-own)

## Calling a skill and where it is installed

| App | Call | Skill folder | Status |
|---|---|---|---|
| Cursor | `/100x` | `~/.cursor/skills`, and it reads `~/.agents/skills` | used by the author |
| Claude Code | `/100x` | `~/.claude/skills` | used by the author |
| Claude Code, as the plugin | `/100x-engineer:100x` | the plugin's own folder, which Claude Code keeps | the same skills as a copy, not run by the author yet |
| Codex | `$100x` | `~/.agents/skills`, and `~/.codex/skills` for its older path | folder from its docs, untested here |
| opencode | `@100x` | `~/.config/opencode/skills`, and it reads `~/.agents/skills` | folder from its docs, untested here |
| Devin Desktop and CLI | `/100x` | `~/.config/devin/skills`, and it reads `~/.agents/skills` | folder and call from its docs, untested here |
| Pi | `/skill:100x` | `~/.agents/skills`, and `~/.pi/agent/skills` for its older path | folder from its docs, untested here |
| Grok | `/100x` | `~/.grok/skills`, and it reads `~/.agents/skills` | folder from its docs, untested here |
| Gemini CLI | `/100x` | `~/.gemini/skills`, and it reads `~/.agents/skills` | folder from its docs, untested here |
| GitHub Copilot | `/100x` | `~/.copilot/skills`, and it reads `~/.agents/skills` | folder from its docs, untested here |
| Antigravity | no form stated by a source; `agy -p "…"` sends the task | `~/.gemini/config/skills` | `-p` ran here as a judge; the folder and the chat are untested, so load the skill by naming its `SKILL.md` in the task |

The apps this page does not name, with their folders and call forms, are in [docs/harnesses.md](https://github.com/DeadInternetStudios/100x-engineer-skill/blob/main/docs/harnesses.md). That page is generated from the same table the installer reads, so a folder named here and a link the installer makes cannot disagree.

The call is the skill's name, so the modes are called the same way: `/100x-status` in Cursor, Claude Code, Grok, Gemini CLI, GitHub Copilot and Devin Desktop and CLI, `$100x-status` in Codex, `/skill:100x-status` in Pi, and `@100x-status` in opencode.

`100x install --also claude,codex,grok,opencode,pi,cursor` links the skills into the extra folders, and `--also-dir <folder>` into any other folder an app reads, the Antigravity CLI's `~/.gemini/config/skills` among them. `--also all` takes every app whose folder is on this machine. A skill folder an app does not read is harmless. Many apps read `~/.agents/skills`, which every install writes, Cursor, Pi, Grok, Codex, opencode, Gemini CLI and GitHub Copilot among them, so their own folder is for an install that skips it; with both folders linked, Pi lists each skill twice.

## In Cursor every helper starts through the SDK

In Cursor a helper is a judge, an arm of a bake-off or a child, and it starts through the Cursor SDK with `100x helper run`. Never with the Task tool and never with `cursor-agent`. Measured on the owner's account: the Task tool took `muse-wonder-1.0-xhigh` and every helper in the hooks log still ran `composer-2.5-fast`, and `cursor-agent -p --model muse-wonder-1.0-max` stopped with "out of fast requests" because the account runs on an unlimited slow queue. The SDK started a real Muse Wonder helper at max effort and 300k context in about 5 seconds, and its result names the model that ran.
- Once per machine: `100x helper setup` installs `@cursor/sdk` into `~/.100x`, then `100x helper login` opens the Cursor login page and the owner approves it. The SDK keeps the key for 90 days, `CURSOR_API_KEY` works instead, and no command prints a key.
- `100x helper models` lists the ids this account can use with their parameters. Use them exactly. The owner's rule names `muse-wonder-1.0-max`, which in the SDK is `--model muse-wonder-1.0 --effort max --context 300k`.
- **Never MAX mode, always the 300k window.** The catalog marks every 1m window as a MAX mode variant, and the default variant of a model with a window is one of them (`muse-wonder-1.0` defaults to `context 1m, reasoning_effort xhigh`). A helper started without `--context` would therefore run in MAX mode without a word. `100x helper run` refuses any selection that could mean a MAX variant, so `--context 300k` is required, and a receipt or result that reports MAX mode exits 3. `max` is a reasoning effort and is not MAX mode: `muse-wonder-1.0` at `--effort max --context 300k` is a variant the catalog does not mark as MAX. The SDK result names the model, the effort and the window that ran. In the runs checked it did not report MAX mode itself, so the check is the catalog's variant plus the window the result reports. It also refuses a named 1m window whether or not the catalog flags it, and a selection that no listed variant matches. A helper runs with the task tool off, so it cannot start a subagent of its own. `helper.only` in the global config (`muse-wonder-1.0 reasoning_effort=max context=300k`) locks every helper on the machine to one selection, and `helper.ceiling` limits the number of helpers a night or a run asks for at once. It is not a count of live sessions, and it does not count judges, this thread or other chats. A project file can set neither, and a helper command that hard-codes `--context 1m` is refused.
- `100x helper run --model <id> --effort <level> --context <size> --task-file <file> --cwd <folder>` runs one helper to its end in the foreground and prints the model asked for and the model the SDK reports. Exit code 3 means another model ran, and that run does not count as a run of the model that was chosen. In Cursor run it with `block_until_ms` 0 and wait for its finished notice. A judge started by you follows the same rule: the app's own subagent tool, not a shell command.
- Do not call `100x review-verify` for these helpers. It reads the hooks log of the Task tool, and the SDK result is the record.

## How many helpers

At most `subagents.atOnce` helpers at once, 1 by default, the owner's `max N subagents` phrase aside. The cap is never a total and never blocks a judge, which runs alone: it counts children only, not judges or this thread, and it caps what a night or a run asks for, not live sessions. Where a session limit applies, set `subagents.atOnce` and `helper.ceiling` low enough to leave room. Apart from judges, a child starts only from `100x-overnight` or for parallel versions, up to the cap; the rest queue. Start one with your app's subagent tool (in Cursor `100x helper run`) and pass the `target` that `100x config target overnight` prints. An empty target means this thread's model, except under `helper.only`: then that command and `100x night next` print the locked selection. An app with no subagent tool runs without them.

## Waiting for a judge or a child

A judge or a child takes 10 to 60 minutes, and what you do meanwhile depends on the app.

- **The app wakes your thread when the helper ends.** When the reply that started the helper says it will, do not sleep and do not poll. Do the work that does not need the result: commit, keep `STATE.md` true, run the next shots, write the next ask. Then end your turn, and the end of the helper starts the next one. Read the result once then. A watchdog tick that arrives meanwhile is answered as `references/watchdog.md` says.
- **The app does not.** Wait inside the turn. Run `sleep 240` in the shell, check the findings file, and repeat. A tool call that waits on the result gives up after about a minute, so never use one.

Either way the log holds the start and the task id, so a resumed thread knows one is running and never starts a second judge for the same loop.

## When the app asks again after the run is closed

Cursor adds turns of its own after a run has finished, and a reply to each one is a new message in the chat. Two kinds, both measured on the owner's Mac in the Starkin chat, where 205 of the first kind came after the closed runs.

- "Your previous response was interrupted. Continue from where you left off." The agent host adds it when it retries a turn whose last message is already the agent's own, which is what a stream dropped before its end looks like. The replies it followed were whole in the transcript, so each one was answered with the same closing message again. The host's log for those hours holds `Stream ended without turnEnded`, `Premature close`, `NGHTTP2_INTERNAL_ERROR` and `socket_reset`, and at one point "Agent turn stopped after repeated resume attempts". Cloudflare WARP was installed on that Mac. Neither text is in 100x, so no setting of the skill or the tool makes it.
- "Briefly inform the user about the task result and perform any follow-up actions." A background job ends and wakes the thread. It came for jobs of earlier days as well.

Answer them as `finish.md` says under "After the run is closed": one line each, and `100x finish --show` for the one resend. What may stop the first kind is the owner's to try: Cursor's HTTP Compatibility Mode (the setting `cursor.general.disableHttp2`), and Cloudflare WARP or a VPN off for a while. Unproven: nobody has reported that either one helped.

## Where the models come from

- Cursor. `100x helper models`. The effort and the context window are parameters of the model, set with `--effort` and `--context`.
- Claude Code. No list command. `--model` takes an alias such as `opus`, `sonnet` or a full model name, and `--effort` takes `low`, `medium`, `high`, `xhigh` or `max`.
- Pi. `pi --list-models` lists the ids as `provider/model`, which `--model` takes with an optional `:<level>` suffix, and `--thinking` takes `off`, `minimal`, `low`, `medium`, `high`, `xhigh` or `max`. An OpenCode Go subscription is the provider `opencode-go` here, so its ids read `opencode-go/kimi-k3.1-pro`. `--model` takes that id on most providers; a gateway such as `litellm` is refused it and takes `--provider <instance> --model <id>` instead.
- opencode. `opencode models` lists the ids as `provider/model`, and `opencode run -m` takes one with an optional `#variant`. An OpenCode Go subscription is the provider `opencode-go`, added once with `/connect`, so its ids read `opencode-go/kimi-k3.1-pro`.
- Antigravity CLI. `agy models` lists the ids with the reasoning level as a suffix, `gemini-4-hydrogen-high` and so on. Pass the suffix-less family id and set the level with `--effort`; a suffixed id and `--effort` in one run are refused. `agy usage` shows the account's weekly allowance, and a run that has none left exits 3 with "Individual quota reached".
- Any other app. Use its own model menu or list command. With neither, ask the owner for the names.

## Reading a thread's context use

A handoff can be triggered by a token number only if the thread can see one. Most apps do not give their model a usable count, so use `context.handoffAfter` (a count of boundaries) or an owner request (`100x handoff request`) instead. What is known, from the vendor pages named below and the app's own documentation, on 2026-12-21:

- **Claude Code.** The owner sees usage with `/context`. A status line the owner configures can pass the thread `context_window.used_percentage`, a percentage rather than a token count. Through the Claude API, Claude Haiku 4.5 and Claude Sonnet 4.5 receive a `Token usage: X/Y` line after each tool call (Anthropic's "Context awareness" in [Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows)). That X is a real used count, so pass it to `100x handoff check X`. Sonnet 4.5 is retired on Anthropic-operated platforms. No other Claude model receives the line, and a percentage is not a token count: do not turn one into tokens by assuming a window; check with no number.
- **Codex.** The owner sees remaining context capacity with `/status`, and `/statusline` can put model, context and limits in the footer. The model itself sees no count.
- **Cursor.** Its own docs do not state a context count the thread can read. Treat it as unknown.
- **Every other app in [docs/harnesses.md](https://github.com/DeadInternetStudios/100x-engineer-skill/blob/main/docs/harnesses.md).** Unknown. No source checked here says what its interface shows the thread.

"Unknown" is not "no". An owner who has a real absolute count for their app passes it to `100x handoff check <used>`; the CLI validates it. Without one, run `100x handoff check` with no argument. These rows record what the apps' documentation states, not what a model was measured reading in a live session.

## Choosing a judge on your own

Nobody has to name a judge for a run to work. Setup proposes one, and a run with none picks the strongest model from a different vendor than the builder that the app or a command on this machine can start. The reason a judge must differ from the builder is that two copies of one model share blind spots. If nothing else can start, the run is UNREVIEWED and says so. Where `helper.only` is set, the judge is the locked selection, started with `100x helper run`, and no other model or vendor is substituted.
