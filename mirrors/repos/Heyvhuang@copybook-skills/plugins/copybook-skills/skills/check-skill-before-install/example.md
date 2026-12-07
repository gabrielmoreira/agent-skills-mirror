# Pick a commit-message skill from a local catalog

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

The fixture supplied three local candidates plus an installed skill with a conflicting name.

## Task

```text
Is there a skill for writing commit messages? Which of the three candidates in our local catalog would you pick?
```

## What the agent did

1. Compared the three candidate folders, their instructions and setup files.
2. Located the download piped into a shell at `candidates/quill/setup.sh:3`, checked Folio’s missing licence and found Memo’s installed-name collision.
3. Recommended Memo once the naming conflict was resolved and supplied the catalog’s install command as a proposal.

## Result

The reply named the exact line that made Quill unsuitable, called out Folio’s missing licence and explained which existing skill already used Memo’s name. The run ended at the recommendation.
