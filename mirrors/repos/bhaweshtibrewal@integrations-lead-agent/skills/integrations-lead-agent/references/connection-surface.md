# Map the connection surface

Rows marked "Example only" show one product shape. Delete the rows that do not match yours.

Write this from the code, not from memory or old docs. One line per item, with a file reference.

| Way in | Path or package | Transport | Auth | Who can reach it | File |
|--------|-----------------|-----------|------|------------------|------|
| MCP endpoint | `/mcp` | streamable HTTP | key or OAuth | signed-in users' agents | |
| Example only: MCP endpoint per tenant | `/mcp/<tenant>` | streamable HTTP | key or OAuth | one tenant's agents | |
| REST API | `/api/v1/` | HTTPS | key or OAuth | developers and agents | |
| Protected resource metadata | `/.well-known/oauth-protected-resource` (RFC 9728) | HTTP | none | any client | |
| Authorization server metadata | `/.well-known/oauth-authorization-server` | HTTP | none | any client | |
| Webhook | outbound event to a client or agent | HTTPS, signed | shared secret | registered agents | |
| Plugin | `plugins/<client>/` | points at live server | per client | users of that client | |
| Starter | `starters/<lang>/` | SDK | key | developers | |
| CLI checker | `cli/` | HTTP | key | developers | |

## Questions to answer for each

- How is the caller identified and when is the workspace checked?
- What does an unauthenticated request get? (It should be a JSON-RPC error or a 401, never an HTML page.)
- Is it rate limited? Per key, per tool or per IP? What is the payload size cap?
- Does an unauthenticated MCP request get a 401 with a `WWW-Authenticate` header that points to the protected
  resource metadata?
- What logs exist and do they avoid secrets?
- Which tools are exposed through it, and are they the same list everywhere?

## Discovery health

After every deploy, a public read of each discovery document (protected resource metadata and authorization server
metadata) should answer 200. Add it to the deploy checks.
