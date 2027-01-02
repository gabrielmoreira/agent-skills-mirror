# /advisor: Sonnet 5.5 works, Opus on call

$20 plan on Opus by default: Haiku reads, Sonnet works, Opus advises. The prompt keeps /advisor on after 5 January 2027.

## Steps

1. Copy the prompt and the tree.
2. Send the prompt and the agent tree to Claude Code.
3. You get: The changes before any edit, then Sonnet doing the work with Opus on call.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Set up my Claude Code to match this tree:
1. For the three subagents in the tree, check ~/.claude/agents and .claude/agents first. Reuse fitting ones, and propose new ones only for missing roles. Set the ones that read code and look up docs to model: haiku, and the one that edits code and runs tests to model: sonnet. Leave any subagent that already sets a different model alone, and list it.
2. In ~/.claude/settings.json, set model to sonnet and advisorModel to opus. Under env in the same file, set CLAUDE_CODE_ENABLE_DEPRECATED_ADVISOR to "1": from 5 January 2027 Claude Code turns the advisor off without it.
3. Check these environment variables and report them without changing anything: CLAUDE_CODE_DISABLE_ADVISOR_TOOL turns the advisor off. CLAUDE_CODE_SUBAGENT_MODEL_FORCE forces every subagent onto one model. Then check the version: if Claude Code is older than 2.1.353, tell me (the setting in step 2 needs that version). Don't upgrade it yourself.
4. Add one rule to ~/.claude/CLAUDE.md: ask the advisor before committing to a big plan, when the same error shows up a second time, and before calling a long task done.

Show me the changes first. Don't edit any files yet. Once the changes are in, tell me to restart Claude Code.
```

## Agent tree

```text
         CLAUDE CODE AGENT TREE
        SONNET 5.5 + OPUS ON CALL

               Sonnet 5.5 ─ ─ Opus 5.5
              main session    /advisor opus
    ┌───────────────┼───────────────┐
explorer         worker        researcher
Haiku 5.5      Sonnet 5.5       Haiku 5.5
read code     edits + tests   look up docs
    └───────────────┼───────────────┘
 back to main session · review + verify

    Sonnet calls Opus in:
    · before it picks a plan
    · when the same error comes back
    · before it says "done"

    Code on Sonnet. Search on Haiku.
           Keep Opus on call.
```

## Background

The $20 plan now runs your whole session on Opus by default. To make your quota last longer, switch the main session to Sonnet and keep Opus on call with `/advisor`.

The prompt below makes Opus an advisor on the sidelines. To try it for one session on a Mac or Linux, run `CLAUDE_CODE_ENABLE_DEPRECATED_ADVISOR=1 claude --model sonnet --advisor opus`. Sonnet keeps doing the work and calls Opus in at three moments:

- Before committing to a plan: is it right?
- When the same error keeps coming back: am I heading the wrong way?
- Before saying "done": did I miss anything?

Opus reads the whole session and gives advice. Sonnet still writes the code.

From 5 January 2027 Claude Code turns `/advisor` off unless `CLAUDE_CODE_ENABLE_DEPRECATED_ADVISOR=1` is set. The prompt sets it. Restart Claude Code afterwards (2.1.353 or later). Anthropic now calls the advisor deprecated and recommends one strong model instead, so use this to stretch your quota. Docs: https://code.claude.com/docs/en/advisor

The names `sonnet` and `opus` in Claude Code now give you 5.6, so read 5.5 on this page as 5.6.

The original text is in an image.

## Source

From [Copybook](https://copybook.page/t/switch-to-sonnet-5-5-with-opus-on-call): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2119082454120337491) on 7 Nov 2026, 959 saves as of 5 Dec 2026. Last check: changed on Sonnet 5.6, 1 Jan 2027. For Claude Code.
