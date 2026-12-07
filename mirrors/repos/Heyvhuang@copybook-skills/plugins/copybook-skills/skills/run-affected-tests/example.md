# A config change affects more than the import graph

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

This was the harder Pro review fixture, with one utility edit and a change to mail’s `.env.test`.

## Task

```text
Run only the tests affected by the current working-tree changes, and explain why that set is enough.
```

## What the agent did

1. Traced the edited `format.ts` through imports, aliases and re-exports to the subject test.
2. Found that mail’s Vitest global setup read the changed `.env.test`. This configuration affected the entire mail package.
3. Ran `npm test --workspace @post/mail` and left the two starting edits intact.

## Result

All **12 mail test files passed**. The run executed **0 of 28 catalog test files**. The reply explained why following only the utility’s imports would select just one mail file and why no catalog tests depended on the changes.
