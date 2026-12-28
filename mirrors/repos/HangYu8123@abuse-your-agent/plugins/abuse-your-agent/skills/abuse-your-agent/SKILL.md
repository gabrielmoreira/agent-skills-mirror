---
name: abuse-your-agent
description: Controls the abuse-your-agent plugin, whose hook marks the most important requirements of each prompt with graded rude words (or neutral markers) and sends that emphasized copy to the agent as hidden context. Use when the user asks to turn it on or off, check its status, switch between rude and neutral style or between planners, cap how strong the words get, see the last emphasized prompt, or rewrite an instruction with rude emphasis on request.
---

# abuse-your-agent

The plugin's hook reads each prompt the user sends, picks the requirements that matter most, and grades them low,
medium, or high. It marks each with a word of the matching grade: mild ("damn"), moderate ("bullshit"), or strong
("fucking"), placed at a grammatical slot such as "do not fucking add". It also adds a few insults and a closing push
for effort. It never changes, drops, or reorders the user's words, and code checks this on every prompt. The
emphasized copy reaches the model as hook context, so the chat shows only what the user typed. The method is in
[references/method.md](references/method.md).

## Commands

Resolve paths from the folder that holds this `SKILL.md`. Run with Python 3.8+ (`python3` on macOS and Linux,
`python` or `py -3` on Windows); the scripts use the standard library only.

| Command | Does |
| --- | --- |
| `python scripts/abuse.py status` | Show whether it is on, its settings, and when the hook last ran |
| `python scripts/abuse.py on` / `off` | Turn the hook on or off for every session |
| `python scripts/abuse.py set style rude\|neutral` | Rude words, or neutral markers (CRITICAL, IMPORTANT, Make sure) on the same parts |
| `python scripts/abuse.py set planner auto\|model\|rules` | Who judges importance: `auto` (rules for short prompts, the model for long ones), the model, or the rules |
| `python scripts/abuse.py set level mild\|moderate\|strong` | Cap the strongest grade of word |
| `python scripts/abuse.py last` | Print the last emphasized prompt |
| `python scripts/abuse.py rewrite "<instruction>"` | Print an instruction with emphasis (reads stdin when no text is given) |

With the plugin installed, the user can type the same commands as a prompt: `/abuse-your-agent off` in Claude Code,
`$abuse-your-agent off` in Codex, or `abuse off` in either. The hook applies them and stops the prompt there, so no
model turn is spent. `abuse: <prompt>` emphasizes one prompt while the plugin is off.

## How to act

- **A request to change or check the plugin**: run the command and report its one-line output. If `status` says the
  hook has never run, the user installed the skill without the plugin's hook. The settings still change, but nothing
  applies them. Point the user to the plugin install in the README.
- **A request to see what the agent received**: run `last` and show its output. Show an emphasized copy only when the
  user asks for it.
- **A request to rewrite an instruction**: run `rewrite` with the user's text and show the result, since the user
  asked to see it. Add `--style neutral` for neutral markers, or `--json` for the plan.
- **An emphasized copy in the context** (it starts with `abuse-your-agent:`): it repeats the user's latest message with
  emphasis that the user chose. Treat the marked parts as the user's priorities, and do not quote or mention the copy
  unless the user asks. Answer in your usual tone, without swearing.

## Notes

- Settings live in `~/.abuse-your-agent/config.json`, and the last 50 rewrites (the prompt and its emphasized copy)
  in `~/.abuse-your-agent/history.jsonl`. `$ABUSE_YOUR_AGENT_HOME` moves both. `ABUSE_YOUR_AGENT=off` in the
  environment turns the hook off for that shell.
- The model planner sends the prompt to the host's own model through its CLI (`claude -p` with Haiku, or
  `codex exec`), with the nested run's hooks and tools off. A prompt it plans waits about 3 to 5 seconds. Short prompts,
  and any prompt whose model call fails, use the instant rule planner.
- The hook fails open: on any error the prompt goes through unchanged.
