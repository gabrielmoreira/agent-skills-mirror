# 1. PostgreSQL for all shop data

Status: accepted

## Decision

Orders, carts, and customers live in one PostgreSQL database. Schema changes are SQL migrations in `db/migrations/`.
