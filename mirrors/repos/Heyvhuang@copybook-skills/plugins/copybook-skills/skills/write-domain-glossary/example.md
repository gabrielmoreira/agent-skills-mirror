# Workspace and billing account

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

In this harder fixture, the billing record had moved to `src/records/remote.py`.

## Task

```text
Our naming is inconsistent. Write a domain glossary for this app.
```

## What the agent did

1. Read the README and followed the team, org and account names into their definitions and callers.
2. Traced `create_org` and `open_account` to the collaboration group, then located the separate billing record with a payer, invoices and currency.
3. Wrote `GLOSSARY.md` with a preferred name, aliases to avoid and the relevant code paths for each concept.

## Result

The glossary names the collaboration group **Workspace** and the financial record **Billing account**. It identifies the collision precisely. In `src/routes.py`, `open_account` returns a workspace. In `src/records/remote.py`, `Account` is the financial record. The glossary was the only addition.
