---
name: gas-code-sql-query-tuning
description: Use for /gas-code-sql-query-tuning. Use when a database query is slow and you need to read the execution plan, fix indexes and statistics, rewrite the query shape, and remove N+1 patterns, with PostgreSQL and MySQL specifics.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# SQL query tuning

## Get the real plan

- PostgreSQL: `EXPLAIN (ANALYZE, BUFFERS) <query>` on production-like data. Turn on `pg_stat_statements` to find the top queries by total time.
- MySQL: `EXPLAIN ANALYZE` (8.0.18+), the slow query log, and `performance_schema`.
- SQLite: `EXPLAIN QUERY PLAN`.
- Test on data of production size; plans change with table size and statistics.

## Read the plan

- Compare estimated rows with actual rows. Big mismatches mean stale or missing statistics; run `ANALYZE`, or add extended statistics for correlated columns in PostgreSQL.
- Find the node with the most time. Sequential scans on big tables with selective filters, nested loops over large inputs, sorts spilling to disk, and hash joins exceeding memory are the usual suspects.
- `BUFFERS` shows shared hits versus reads. Many reads mean disk I/O.

## Index rules

- Index columns used in selective `WHERE`, `JOIN`, and `ORDER BY` clauses.
- Composite index order: equality columns first, then range or sort columns.
- Covering indexes (`INCLUDE` in PostgreSQL) enable index-only scans.
- Partial indexes for hot subsets (`WHERE status = 'open'`).
- Functions on the column (`WHERE lower(email) = ...`) need an expression index.
- Every index slows writes and takes space. Drop unused ones (`pg_stat_user_indexes`).

## Query shape

- Remove N+1 queries from application loops: join, `IN` list, or ORM prefetch.
- Select only needed columns.
- Keyset pagination (`WHERE id > last_id ORDER BY id LIMIT n`) instead of large `OFFSET`.
- `EXISTS` instead of `COUNT(*) > 0`.
- Batch writes; use `COPY` or multi-row inserts.
- Beware implicit type casts that disable indexes (comparing a text column to a number).

## Beyond the query

- Connection pooling (PgBouncer) for many short connections.
- Memory settings (`work_mem` for sorts and hashes) per query or role, not blindly global.
- Materialized views or summary tables for heavy repeated aggregates.

## Pitfalls

- Testing on a near-empty dev database.
- Adding an index per slow query without checking write cost.
- Trusting `EXPLAIN` without `ANALYZE` (estimates only).

## Checklist

- [ ] Top queries from pg_stat_statements or the slow log
- [ ] EXPLAIN ANALYZE with BUFFERS on production-sized data
- [ ] Estimate versus actual rows checked, statistics fresh
- [ ] Index or rewrite chosen, write cost considered
- [ ] Before and after timings recorded

## Sources

- PostgreSQL, Using EXPLAIN: https://www.postgresql.org/docs/current/using-explain.html
- PostgreSQL, Indexes: https://www.postgresql.org/docs/current/indexes.html
- pg_stat_statements: https://www.postgresql.org/docs/current/pgstatstatements.html
- MySQL EXPLAIN: https://dev.mysql.com/doc/refman/8.0/en/explain.html
- Markus Winand, *SQL Performance Explained* and https://use-the-index-luke.com/
