# Integration diff review checklist

What the probe cannot see, for reading a change. Run `scripts/mcp_probe.py` first. Findings as `file:line, severity, issue, fix`. Severities: Blocker, Major, Minor.

## Admission
- [ ] Nothing executes until the caller's credential is resolved and workspace access is confirmed.
- [ ] Errors are JSON-RPC errors or 401 or 403, never an HTML page or a redirect.
- [ ] MCP and well-known paths are never blocked by user agent.

## Tools
- [ ] Tools call route handlers. No route logic copied in.
- [ ] Output shows no more than the route shows the same caller. An outsider test exists.
- [ ] Each tool carries a human title plus a read-only or destructive hint that fits.
- [ ] Every string input has a max length.
- [ ] Existing clients get unchanged answers for unchanged tools (see `tool-versioning.md`).
- [ ] No tool changed its meaning in place. Removed fields were deprecated first, with a date.
- [ ] If you publish a tool list or count, it is updated everywhere or left unchanged.

## OAuth (to the MCP authorization spec version you target; check the version first)
- [ ] Protected resource metadata is public at `/.well-known/oauth-protected-resource` (RFC 9728) and names the
      authorization server.
- [ ] An unauthenticated request gets a 401 with a `WWW-Authenticate` header whose `resource_metadata` points to it.
- [ ] Authorization server metadata is correct and public.
- [ ] PKCE required. Redirect URIs matched exactly.
- [ ] Tokens short-lived, scoped to the approved workspaces, revocable.
- [ ] Refresh tokens rotate. Reuse is detected.
- [ ] Consent screen names the client and the workspace.

## Webhooks
- [ ] Outbound payloads are signed. The signature covers a timestamp to stop replays.
- [ ] Receivers are told how to verify.
- [ ] Payloads carry ids, not private content, where possible.

## Rate limits and abuse
- [ ] Limits exist per key and per tool. Expensive tools have a lower limit.
- [ ] Request and payload size caps on MCP calls and inbound webhooks. Oversize answers 413, not a crash.
- [ ] A 429 carries `Retry-After`. Clients are told the limits in the guide.
- [ ] Webhook receivers reject unsigned, stale (timestamp outside a few minutes) or repeated deliveries.
- [ ] Failed auth attempts are counted and slowed per key and per IP.
- [ ] Logs record key id, tool and result, never the token or payload secrets.

## Plugins and starters
- [ ] Plugins point at the live server. Version bumped only when package text changes.
- [ ] No secret in any package file or example.

## Evidence
- [ ] Tests, type check, build and lint output pasted.
- [ ] Auth, token and signing changes got one independent look.

## Verdict
Safe to ship, safe with small points open or not yet.
