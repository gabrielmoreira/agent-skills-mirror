# Proof plan template

```markdown
# Proof plan: <feature or release>

Environment: <production | staging>
Deployment: <id>   Commit: <sha>
Approved by: <owner, for any production write>

## Done when (split into clauses)
1. <clause>
2. <clause>

## Pre-flight (all true before anything is written)
- [ ] Deployment and commit match the branch that was reviewed.
- [ ] Test accounts exist on a test domain we own.
- [ ] Test sign-in works without disabling bot protection.
- [ ] Kept data listed below is identified by id.
- [ ] Cleanup script is ready and was dry-run.

## Steps
| # | Proves clause | Action | Evidence expected |
|---|---|---|---|
| 1 | 1 | <action> | <id, status, screenshot> |
| 2 | 2 | <action> | <id, status, screenshot> |

## Data created
- <table or object>: <how cleanup finds and removes it>

## Kept data (never touch)
- <ids>

## Cleanup check
- <query or screen that shows the data is gone>
```

Tip: if you cannot name the evidence for a clause, the clause is too vague. Rewrite it with the owner.
