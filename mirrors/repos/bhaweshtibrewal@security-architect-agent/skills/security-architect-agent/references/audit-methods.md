# Audit methods (read-only, proof of impact only)

Use these on systems you own or have written permission to test. Stop at proof. No denial of service, no data
changes, no brute force, no enumeration of admin accounts on a live system that is not yours.

## Ownership test (black box)
1. Make two accounts, A and B. Create one of each object type as A.
2. As B, call every route that takes an id with A's ids. Try read, update and delete verbs.
3. Any answer that returns or changes A's data is a Critical finding. Record the route and status, not the data.

## Ownership test (white box)
1. Find the shared helper that checks ownership.
2. List every route that takes an id. Mark the ones that do not call the helper. Each is a finding until proven safe.

## Database policies
- List tables and whether row level security is on. List each table's policies and what they filter on.
- List privileged functions. Any that take a caller-supplied user id must be callable only by the server.
- Check that secret or balance columns are not granted to signed-in users.

## Client bundle search
- Build the client. Search the output for key prefixes, cost tables, internal host names and routing maps.
- Mask anything found to four characters in the report.

## Payments
- Is the price computed on the server? Send a webhook with a bad signature and one with a stale timestamp; both
  must fail. Replay a valid event; the second must be a no-op.

## Headers and exposure
- Save `curl -sI` output per host and route family. Run `checklist.py headers`.
- Check CORS answers for a foreign origin. Check `url=` style parameters for SSRF. Check for dangling subdomains.
