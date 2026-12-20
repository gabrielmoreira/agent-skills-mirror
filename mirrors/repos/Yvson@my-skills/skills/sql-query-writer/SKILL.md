---
name: sql-query-writer
description: Write and explain SQL queries (SELECT/INSERT/UPDATE/DELETE, joins, aggregates, CTEs, window functions) for a stated question and schema. Use when the user asks to "write a query for...", "SQL to get...", "explain this SQL", or needs a query against given tables.
metadata:
  namespace: sql
  topic: sql-query-writer
---

# SQL Query Writer

Answer the question with the simplest correct query for the stated dialect/schema. Output **only** the Markdown with the query first.

## Format

```markdown
## Query (dialect: <PostgreSQL/MySQL/SQLite/…>)

```sql
<query>
```

**What it does:** <one sentence>

| Clause | Role |
|---|---|
| `<clause>` | <what it contributes> |

**Assumptions:** <schema/column assumptions — or "none beyond the given schema">

**⚠️ Notes:** <NULL handling, duplicates, performance/index hints — or omit>
```

## Rules

- **Query first, explanation second.** Dialect stated explicitly; syntax must be valid for that dialect (no cross-dialect guesses).
- **Schema-grounded:** use only tables/columns the user provided or that exist in the repo migrations/models. Unknown columns → `<TODO>` placeholders, never invented names presented as real.
- **Explain clause by clause** (FROM/JOIN/WHERE/GROUP BY/HAVING/ORDER BY/LIMIT, CTEs, window functions) in one clause each.
- **NULL semantics called out** where they bite (`COUNT(col)` vs `COUNT(*)`, `NOT IN` with NULLs, join filtering).
- **Parameters over literals** for user input (`$1`, `?`, `:name`) — never string-concatenated values. Flag injection risks in pasted queries.
- **Performance notes proportionate:** missing-index hints, `SELECT *` avoidance, N+1 patterns — one line each, no tuning essays.
- Keep it to ~1 page. For explanations of existing queries, lead with what it returns, then the clause table.
