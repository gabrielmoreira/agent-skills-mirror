# Database

SQLite in production; `src/db.js` is the in-memory stand-in the tests use.

Every schema change adds the next numbered migration in `db/migrations/` (`0003_...sql` after `0002`). Numbers never repeat and a migration never changes once merged. After adding one, regenerate `db/schema.sql` with `sqlite3 readwell.db .schema > db/schema.sql` and commit both.
