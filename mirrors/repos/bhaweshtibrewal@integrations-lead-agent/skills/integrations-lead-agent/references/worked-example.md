# Worked example: Company A opens its tracker to AI clients

Invented company, invented numbers. One founder, a project tracker, an MCP server with 2 tools that works in the client on
their own desk. A customer writes: "It does not connect." First the probe, then the larger job with OAuth and three clients.

## Day one: ask it what a client asks

The server is `scripts/sample_server.py`. This is the real output of
`python3 scripts/mcp_probe.py http://127.0.0.1:8799/mcp --token-env TEST_TOKEN`, shortened to what is wrong:

```text
  LOOK speaks only the older handshake (2025-11-25): clients that know only 2026-07-28 fail [spec]
  LOOK the 401 has no WWW-Authenticate header with resource_metadata: clients must guess the address [spec]
  FAIL code_challenge_methods_supported has no S256: clients must refuse to go on [spec]
  LOOK new clients can only register the old way, which the spec now calls deprecated. Add client id documents [spec]
  FAIL a request from a strange web page (Origin) is served, it must get a 403 [spec]
  FAIL half a JSON message gets 500 with an HTML page, a client needs a 400 [spec]
  FAIL no title: search_orders [Claude]
  FAIL readOnlyHint, destructiveHint and openWorldHint are not all set to true or false: search_orders, delete_order [OpenAI]
  FAIL says read-only, but the name says it writes: delete_order [ours]
  LOOK text input with no maxLength: search_orders.query [ours]
6 FAIL, 4 LOOK, 3 ok.
```

What the founder does first: the `S256` line, because no client may sign in without it. Then `delete_order`, because a client
that trusts the hint deletes without asking. The repaired server (`sample_server.py --good`) gives `0 FAIL, 0 LOOK, 10 ok`.
Compared with the list saved before, two changes break somebody: `delete_order` is no longer read-only, and `query` now takes
at most 200 characters. Both are right, and both go in the changelog.

## The larger job: OAuth and three clients

By now Company A has a REST API, a key-only MCP server with 12 tools and outbound webhooks. Goal: let Client A, Client B and
Client C connect, with OAuth.

## 1. Connection surface (from the code)

| Way in | Path | Auth | Finding |
|---|---|---|---|
| MCP endpoint | `/mcp` | key | no OAuth yet |
| REST API | `/api/v1/` | key | rate limited per IP only |
| Webhooks | outbound | HMAC, no timestamp | replay possible |
| Protected resource metadata | missing | n/a | needed for OAuth clients |

## 2. Plan

1. Add `/.well-known/oauth-protected-resource` and a 401 with `WWW-Authenticate` on `/mcp`. Done when an
   unauthenticated call returns 401 with `resource_metadata`.
2. Add authorization server metadata, PKCE and exact redirect matching. Done when the OAuth tests pass.
3. Add a timestamp to the webhook signature. Done when a replayed delivery older than 5 minutes is rejected.
4. Add per-key and per-tool limits (60 calls a minute, 10 for `export_report`). Done when the 61st call gets 429.

## 3. Review of brief 1

```text
src/mcp/auth.ts:42, Major, 401 has no WWW-Authenticate header, add resource_metadata pointing to the metadata URL
src/mcp/tools/search.ts:18, Minor, query input has no max length, cap at 500 characters
```

One fix round. The change to sign-in also got one independent look, with the code only.

## 4. Compatibility table after proof runs

| Client | Auth | Label | Evidence |
|---|---|---|---|
| Client A | OAuth | Proven | proof run with a test account, 12 of 12 tools called, 2026-03-02 |
| Client B | key | Documented | vendor docs read 2026-02-20 |
| Client C | key | Untested | none |

## 5. Hand-back

Public words: "Works with Client A. Should work with Client B." Client C stays
out of public copy. The founder submits the listing.
