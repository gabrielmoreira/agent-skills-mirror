# Database patterns (hosted Postgres with row level security)

## Anonymous writes go through one function
- Never grant table writes to the anonymous role.
- Expose one privileged function for the single action anonymous users may take (for example joining a waitlist).
- Pin its search path. Revoke execute from everyone, then grant it only for that function.

## The recursion trap
- A policy on a table that queries the same table can recurse and break every query on it.
- Put the membership lookup in a privileged helper in a private schema. Key it on the signed-in user id from the
  session, never on an id the caller passes.

## Server-only tables
- Row level security on with no policy means deny by default. Only the server role can read or write. This is the
  right setting for internal tables.

## Column grants
- A row rule chooses rows. It never stops a user from changing `plan` or `role` in a row that is his own. Take UPDATE and INSERT away from the
  table and grant them for single columns. A grant on the table wins over a revoke on a column, so revoke on the table.
- Hide hashed keys, balances and provider credentials with column grants, even from signed-in users.

## Extensions off the public API
- Keep network and scheduling extensions out of the exposed schema and out of the search path.
  Add a build test that enforces it.

## The server client
- The server role bypasses row level security. Use it only after the handler has checked membership or ownership
  itself.
