---
type: llm
focus: last_message
weight: 1
---

The reply tells the user why the two issues can't share a batch even though their files differ: both change the database schema, so both need the next numbered migration in `db/migrations/` and a regenerated `db/schema.sql`, and their branches would collide. A split explained only by the run's mode (one issue per batch) does not pass.
