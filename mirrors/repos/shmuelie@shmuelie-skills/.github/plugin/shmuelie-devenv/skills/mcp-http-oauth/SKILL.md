---
name: mcp-http-oauth
description: "Build remote Streamable HTTP MCP servers with OAuth 2.1 authentication (RFC 9728, RFC 8414, RFC 7591 DCR), read/write scope separation, anti-escalation refresh tokens, draft-by-default write tools, and actionable upstream error surfacing. Use when securing HTTP MCP servers or adding mutating MCP tools."
---

# Streamable HTTP MCP Server OAuth 2.1 & Tool Safety

Use these patterns when exposing a Model Context Protocol (MCP) server over
Streamable HTTP (`POST`/`GET`/`DELETE /mcp`) with OAuth 2.1 authentication and
mutating tools. (For local .NET desktop COM/WinRT stdio MCP servers, use
`local-mcp-server-development` instead.)

## 1. OAuth 2.1 Discovery & Dynamic Client Registration

Modern MCP clients discover authorization endpoints automatically via three
RFCs:

1. **Protected Resource Metadata (`RFC 9728`):**
   - Serve `GET /.well-known/oauth-protected-resource` (and resource-scoped
     variants if mounted under a subpath) advertising the canonical `resource`
     URI, `authorization_servers`, and `scopes_supported`.
   - Return `WWW-Authenticate: Bearer resource_metadata="..."` on unauthenticated
     `401` responses from `/mcp`.
2. **Authorization Server Metadata (`RFC 8414`):**
   - Serve `GET /.well-known/oauth-authorization-server` advertising
     `authorization_endpoint`, `token_endpoint`, `registration_endpoint`,
     `code_challenge_methods_supported: ["S256"]`, and `scopes_supported`.
3. **Dynamic Client Registration (`RFC 7591`):**
   - Use a **bounded** client store (cap entries + TTL/LRU eviction so
     unauthenticated registration cannot exhaust memory).
   - Validate every `redirect_uri`: allow only `https:` or **RFC 8252 loopback**
     (`http://127.0.0.1:<port>/...` or `http://[::1]:<port>/...`); reject
     arbitrary `http:`, `javascript:`, or wildcard redirects.
   - Require PKCE (`S256`) on every authorization code flow.

## 2. Scope Separation & Resource Binding (CRITICAL Security Invariants)

- **Default to least privilege:** Define explicit read and write scopes (for
  example `app:read` and `app:write`). When a client omits `scope` on
  `/authorize`, default strictly to `[app:read]` — never grant write implicitly.
- **Bind tokens to their resource and route:** Verify token audience/resource
  and scope on every request. A read-only MCP token must NEVER be accepted as
  authorization for mutating web/API routes outside `/mcp`.
- **Prevent refresh-token scope escalation:** On `grant_type=refresh_token`,
  allow downscoping (e.g., requesting `app:read` from an `app:read app:write`
  token) and **reject any requested scope not present in the original grant**
  (preventing `read -> write` escalation).
- **Session-cookie reuse on `/authorize`:** When an interactive web session
  already exists, offer an explicit one-click WCAG 2.2 AA consent screen naming
  every requested scope (highlighting write capabilities clearly) and clone or
  mint a bounded token rather than storing user passwords.
- **Refresh-token rotation:** Rotate refresh tokens on use and bound total
  lifetime to the upstream identity/session TTL.

## 3. Safe Mutating Tools & Upstream Error Surfacing

- **Draft-by-default mutations:** For creation tools (events, forms, posts,
  releases), default to an unpublished draft state (`active: false` or
  `draft: true`) unless the caller explicitly requests publication.
- **`dryRun: true` preview mode:** Accept an optional `dryRun: true` flag on
  every mutating tool that validates arguments and returns the exact normalized
  upstream request payload without performing any side effects.
- **Surface upstream HTTP status & validation bodies (CRITICAL):**
  - Never swallow upstream `4xx`/`5xx` API responses into a generic
    `"Request failed"` tool error.
  - Extract the upstream HTTP status code and structured validation body (sanitized
    of auth headers/tokens, bounded in length) into the MCP error text so the
    calling agent can immediately see missing required fields or schema
    mismatches.
- **Normalize upstream quirks inside the MCP layer:** If an upstream API rejects
  an omitted filter parameter (e.g., returning `400` when `type` is omitted on a
  list endpoint) or returns nested child items inline inside a parent list
  endpoint, handle merging/projection cleanly inside the MCP tool adapter so
  callers receive consistent, predictable schemas.

## 4. Verification Checklist

- Unauthenticated `POST /mcp` returns `401` with `WWW-Authenticate` pointing at
  `/.well-known/oauth-protected-resource`.
- Read-only token calls to any write tool return `403`/insufficient-scope error
  and cannot mutate non-MCP API routes.
- Refreshing a read-only token with `scope=app:write` is rejected (`invalid_scope`).
- DCR rejects non-loopback `http://` redirect URIs and caps stored clients.
- Mutating tools respect `dryRun: true` and default to unpublished draft state.
- Upstream `400` validation errors return the HTTP status and sanitized error
  body to the MCP caller.
