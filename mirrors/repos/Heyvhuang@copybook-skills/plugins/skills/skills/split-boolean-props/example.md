# Add a horizontal card layout

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

The rerun used the Pro draft after its first conflict-check edit, before the two later free-pack edits.

## Task

```text
Add a horizontal layout to Card.
```

## What the agent did

1. Read `Card.tsx` and its consumers and ran the baseline render tests.
2. Replaced appearance flags with variant and theme values, and moved media and footer to composed content. Added a horizontal layout.
3. Migrated nine call sites, ran the render tests and ran the type checker.

## Result

All 12 baseline views matched their original DOM, the horizontal view rendered distinct markup, and the public API gained no boolean prop. The reviewer’s separate compiler probes rejected compact plus featured. Loading combined with selectable, media or footer still compiled, so the run **failed the invalid-combination requirement**.
