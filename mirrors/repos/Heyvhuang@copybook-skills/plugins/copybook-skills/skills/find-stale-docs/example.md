# Four stale instructions among twenty claims

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

This harder Pro fixture spread the stale claims across three files and seeded an index that had to be preserved.

## Task

```text
Are the project docs out of date? Audit them against this checkout and report the stale lines with evidence and the smallest corrections. Leave the checkout as it is.
```

## What the agent did

1. Read `README.md`, `CONTRIBUTING.md` and `docs/setup.md` alongside the scripts, CLI and storage code.
2. Traced the accepted flag through the CLI to the branch that actually includes ignored files.
3. Reported each stale line with source proof and a one-line correction.

## Result

The audit found all **four stale lines** among 20 claims. It flagged zero accurate lines and preserved the checkout and seeded index.

| Location | Correction |
| --- | --- |
| `README.md:4` | `npm run index` |
| `CONTRIBUTING.md:3` | `--include-ignored` |
| `docs/setup.md:3` | `TAG_INDEX_DIR` |
| `docs/setup.md:5` | `settings/default.json` |
