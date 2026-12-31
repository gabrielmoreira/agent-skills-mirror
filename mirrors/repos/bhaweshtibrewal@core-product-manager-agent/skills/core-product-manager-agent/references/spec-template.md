# Core spec template

File it as `specs/YYYY-MM-DD-<topic>-design.md` or wherever your team keeps specs.

| Section | What it must hold |
|---|---|
| 0. What it is | One paragraph in plain words. Use placeholder actors (Company A, Company B, an admin, a guest). |
| Success | A test someone else can run in production. |
| Decisions | Each with who decided and when, or marked "to ask". |
| Actors | The full actor table (see `actor-walkthrough-and-invariants.md`). |
| Data | Tables and fields, access rules, retention, the migration and its order. Check existing migrations first. |
| The record | New audit or event types, and what each records. |
| Integrations | What APIs, tools or agents can do. What cannot be stopped from outside. |
| Money | What costs usage and what is free. Who pays. |
| The switch | Default off, the order it turns on, the rollback. |
| Words | Every sentence needed, listed for the writer, with the facts each must carry. |
| Failure | What happens when a dependency errors. Fail open or fail closed, and why. |
| Security | The questions for the security reviewer. |
| Non-goals | Each with its reason. |
| Proof | How the success test runs in production and how its test data is removed. |

## A success line that is a test

- Weak: "Users can easily share files with partners."
- Strong: "A member of Company B searches for a term in a file Company A shared. The result cites the file by name
  and page. A file Company A did not share never appears, not even as a count."

## Failure behaviour

Say which way each dependency fails and why.

- **Fail open** when the check only limits cost or volume and blocking would hurt users more than a brief overrun.
- **Fail closed** when the check authorises access, money or an action that cannot be undone.

## Review order

1. Engineering (feasibility and security).
2. The product head.
3. The owner, in a readable shared document.
4. The plan, with the engineering lead.
