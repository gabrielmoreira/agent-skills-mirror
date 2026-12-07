# Skill audit: name-only and unused skills

With many skills, the least-used show by name only and get picked less: budget raised, descriptions trigger-first, unused listed.

## Steps

1. Copy the prompt.
2. Send it to Claude Code.
3. You get: A count of skills seen now and after a restart, descriptions trigger-first, unused ones listed.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
audit my skills. list every skill you can see and mark the ones where you only get a name. open ~/.claude/settings.json and set skillListingBudgetFraction to 0.02, or 0.03 if I'm on a 1M context model. rewrite every description so the trigger is in the first line. show me the skills I never use and ask before deleting any. then tell me how many you saw before and how many you'll see after a restart
```

Copybook’s notes for the agent:
Show me the count first, then each rewritten description under its old first line, so I can compare them, and save nothing, settings or skill files, until I say yes.
Ask before you delete, move or rename any skill, and before you edit a skill a plugin installed, since the plugin's next update would overwrite it.

## Background

If you've loaded Claude Code with skills, it'll quietly cut their descriptions down to bare names and never pick them on its own.

Paste this into Claude Code and bring every dead skill back to life.

## Source

From [Copybook](https://copybook.page/t/audit-claude-code-skills-cut-to-bare-names): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2125952719676756047) on 26 Nov 2026, 79 saves as of 3 Dec 2026. Last check: works on Opus 5.5, 6 Dec 2026. For Claude Code.
