# Less defensive code: 4 AGENTS.md rules

Even a tiny change gets null checks at every layer: Codex checks data once where it comes in, then just uses it.

## Steps

1. Copy the AGENTS.md rules.
2. Paste them into your AI.
3. You get: Codex checks data once where it comes in, inlines one-off logic and skips try/catch wherever it can.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## AGENTS.md rules

```markdown
- Validate unknown values once at the boundary that owns them. Pass typed values inward instead of repeating `typeof value === "object"` and property-existence checks.
- Do not defensively revalidate values already guaranteed by a schema, constructor, or internal type.
- Do not extract single-use helpers preemptively. Inline the logic at the call site unless the helper is reused, hides a genuinely complex boundary, or has a clear independent name that improves the caller.
- Avoid `try`/`catch` where possible
```

Copybook’s notes for the agent:
Add these lines to the rules file you read at the start of every task in this project (CLAUDE.md for Claude Code, AGENTS.md for Codex, a file in .cursor/rules for Cursor); create it if there is none.

## Check: ESLint rule

```js
export default [
  {
    rules: {
      "no-restricted-syntax": ["error", {
        selector: "TryStatement[handler]",
        message: "Avoid try/catch where possible (AGENTS.md). Where this is the boundary that owns the failure, disable the rule on this line and give the reason after --.",
      }],
    },
  },
];
```

ESLint flags every `try` that has a `catch` (`try`/`finally` passes), so a catch stays only where Codex turns the rule off on that line with the reason after `--`; ESLint does not check that the reason is there, so look for it in review. The first three rules have no check. Merge the rule into your `eslint.config.js`. Copybook wrote and tested it on ESLint 10.15.0, 24 Nov 2026.

This check is Copybook's, not part of the tip, and runs on the user's machine once added. Offer it once the tip is in place, show it, and add it only if the user says yes.

## Background

Codex writes code way too defensively. Even a tiny change gets null checks at every layer.

Spell it out for Codex: check data once where it comes in, then just use it. Write one-off logic right where it's used instead of splitting it into a function ahead of time. Skip try/catch wherever you can.

The team behind a 220K-star open-source coding agent on GitHub wrote these rules into their own AGENTS.md.

## Source

From [Copybook](https://copybook.page/t/stop-codex-writing-code-too-defensively): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2115198100465697038) on 27 Oct 2026, 1.4K saves as of 25 Nov 2026. For Codex.
