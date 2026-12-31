# Fix patterns

## Cache with expiry (BH-02)
- Every write sets a time to live. Pick it from how stale the data may be, not from habit.
- Never cache per-person data or money data in a cache that lives past the request.
- At charge time read price, balance and entitlement from the database inside the same transaction as the charge.

## Server-only keys (BH-03)
- Keys live in server env vars or a secret store. Client code calls your server, which calls the provider.
- A leaked key: revoke at the provider, issue a new one, check usage logs, then clean files.

## Rate limit key (BH-04)
- Key the limiter on user id or API key id, plus IP as a second limit for signed-out routes.
- Use a shared store so every instance sees the same counts.

## Ownership (BH-06)
```sql
select * from orders where id = $1 and owner_id = $2;  -- $2 is the caller from the session
```
- No row: answer 404. Do not reveal that the id exists.

## Atomic update instead of check-then-save (BH-07)
```sql
update items set stock = stock - 1 where id = $1 and stock >= 1 returning stock;
```
- No row returned means sold out. Alternatives: a row lock in a transaction, an advisory lock or a unique
  constraint that makes the second insert fail.

## Idempotency (BH-08)
- The client sends an idempotency key with each create. The server stores key, request hash and response.
- When that key comes back, send the stored reply again. A repeat with the same key and a different body is an error.
- For payment provider webhooks, store the event id and skip repeats.

## Uploads (BH-09)
- Sniff the type from the first bytes. Allow-list a few types.
- Store under a random name, outside any folder the server executes or renders.
- Serve with a download disposition and nosniff. Cap the size before reading the body.
- Re-encode accepted images to strip active content and metadata.

## Parsers (BH-10)
- Track advisories for image, document and archive libraries. Patch fast.
- Parse untrusted files only in a sandbox with no network and tight limits. If you can, do not parse them.
