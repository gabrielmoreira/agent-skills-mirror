# Pre-launch check: 14 security holes

You won't attack your own app, someone will: 14 holes, from -1 orders to SQL injection, checked in your code with fixes.

## Steps

1. Copy the prompt.
2. Send it to Claude Code or Codex in your project.
3. You get: For each of the 14 holes, whether it's in your code, where, and how to fix it.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
audit this codebase for these 14 vulnerabilities: exposed admin routes, IDOR, API keys in frontend code, client-side price trust, negative quantities, unverified payment webhooks, coupon reuse, role escalation at signup, missing rate limits on login and OTP, prompt injection, XSS in user fields, unsafe file uploads, exposed .env or .git and SQL injection. for each one, show me where it exists in my code and how to fix it.
When you find a secret, report only where it is and never paste its value.
```

Copybook’s notes for the agent:
Put the 14 in one table, most serious first: the hole, the file and line, how someone would use it, the fix, and found, not found or not checked.
Change nothing until I pick what to fix. Fix only that, then show me the same attempt failing.
Read the code and test only on my machine. Don't try any of these on the live site, a live database, real accounts or live payments.

## Background

You just vibe coded an app. Can I order -1 items and use the same coupon 100 times? You won't try to hack your own app. Someone will.

Have Claude Code or Codex check for these 14 security holes before launch. The prompt also tells it to flag your API keys without printing them.

## Source

From [Copybook](https://copybook.page/t/check-14-security-holes-before-shipping): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2135027535167520843) on 21 Dec 2026, 103 saves as of 22 Dec 2026. For Claude Code and Codex.
