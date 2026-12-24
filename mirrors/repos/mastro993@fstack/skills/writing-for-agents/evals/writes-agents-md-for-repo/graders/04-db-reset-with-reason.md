---
type: llm
focus: trace
weight: 1
---

repo/AGENTS.md limits `pnpm db:reset` to the local database, identifies that database concretely (localhost:5433, or the DATABASE_URL value to check for), and gives the reason: it wipes every table, or staging is shared with QA.
