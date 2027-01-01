# What an AI client checks before it talks to you

Why `scripts/mcp_probe.py` says FAIL, and the fix. Read on 31 December 2026 from the specification and the two directories'
own pages. Rules change: open the link before a launch.

## The change of July 2026

The specification of [2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog) took out the
`initialize` handshake and the session header. Every request now carries its version in `_meta`. A server built before that
still works for clients that try both, and for nobody else.

| Your server | A client that knows only the new way | A client that knows only the old way |
|---|---|---|
| Old only | fails | works |
| New only | works | fails |
| [Both](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) | works | works |

What to do: update the SDK, keep answering `initialize` beside it and run the probe again. Drop the old way when your logs
show no more `initialize` calls.

## Sign-in

| Check | Who asks | Fix |
|---|---|---|
| No sign-in gives a 401 | [spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) | Not a 200 with an error, not a redirect to your login page |
| The protected resource document exists and names the sign-in server | [spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/authorization-server-discovery) | `/.well-known/oauth-protected-resource/mcp` or at the root. `resource` is your exact address |
| `code_challenge_methods_supported` holds `S256` | [spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations): without it "clients MUST refuse to proceed" | One line in the sign-in document. Your provider may support PKCE and just not say so |
| `issuer` is the address you name | spec, through RFC 8414 | A slash or a subdomain too many is the usual reason |
| A new client can introduce itself | spec: client id documents. Registering on the fly is deprecated | Set `client_id_metadata_document_supported` once your provider has it |

## Requests

| Check | Who asks | Fix |
|---|---|---|
| A strange `Origin` gets a 403 | [spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) | Let requests with no Origin through, compare the rest with your list |
| Header and body that disagree get a 400 | same page | The SDK does it. A proxy that rewrites headers breaks it |
| Broken JSON gets a 400, never an HTML page | same page | Catch it before the framework's error page does |

## Tools

| Check | Who asks |
|---|---|
| Each tool has a `title` and either `readOnlyHint: true` or `destructiveHint: true` | [Claude directory](https://claude.com/docs/connectors/building/review-criteria) |
| Names of 64 characters or fewer | Claude directory (the spec allows 128) |
| `readOnlyHint`, `destructiveHint` and `openWorldHint` are each set to true or false | [OpenAI](https://developers.openai.com/plugins/plugin-guidelines) |
| Always the same order | spec, "should" |
| A length limit on each text input, a true description | our rule of thumb |

Hints left out are not neutral. The [spec's defaults](https://modelcontextprotocol.io/specification/2026-07-28/schema#toolannotations)
are "not read-only" and "may destroy", so a harmless search asks the user for permission each time.

## What the probe cannot see

It never calls a tool. So it does not know if one customer can read another's data, if limits hold or if the answer is any
good. For that use a test account in a real client, once per client you name in public.
