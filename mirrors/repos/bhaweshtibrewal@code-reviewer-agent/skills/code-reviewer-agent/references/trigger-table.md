# Trigger table

A specialist joins the review only when the diff shows one of these signals. The script uses the same table.

How matching works: a path signal must equal a folder name or a word of the file name (so `files` does not match
`profiles.ts`). A signal that starts with a dot must equal the file suffix (`.sql`) or start a dot file (`.env.local`).
Content signals match whole words on changed lines and skip lines that are only comments. A deleted file keeps its
old path. Markup files (`.tsx`, `.jsx`, `.vue`, `.svelte`) join the browser check only when a changed line has a look
or layout word (class, style, grid, flex, animation and the like).

| Area | Path signals | Content signals | Who reviews |
|---|---|---|---|
| security | `auth`, `login`, `session`, `middleware`, `security`, `headers`, `csp` | password, token, cookie, jwt, oauth, csrf, cors, authorize, permission | Security Engineer Agent (`security-engineer-agent`) |
| data | `migrations`, `.sql`, `schema`, `policies` | grant, revoke, row level security, create policy, alter table, drop table, drop column | Database Engineer Agent (`database-engineer-agent`) |
| money | `billing`, `payment`, `checkout`, `pricing`, `credits`, `webhook` | price, charge, refund, invoice, subscription, signature | Pricing Analyst Agent (`pricing-analyst-agent`) or Usage Metering Engineer Agent (`usage-metering-engineer-agent`) |
| secrets | `.env`, `secrets` | api_key, secret, private key, service role | Security Engineer Agent (`security-engineer-agent`) |
| uploads | `upload`, `storage`, `files` | multipart, content-type, mime, signed url | Security Engineer Agent (`security-engineer-agent`) |
| legal | `terms`, `privacy`, `legal`, `cookie-policy` | terms of service, privacy policy, consent | Head Of Legal Agent (`head-of-legal-agent`) (words only) |
| brand | `.svg`, `logo`, `brand`, `tokens` | colour token, font-family | Design Qa Reviewer Agent (`design-qa-reviewer-agent`) |
| browser | `.css`, `.scss`, `.less`, `.html`, plus markup files with layout words | class, style, grid, flex, animation, keyframes, layout | Qa Engineer Agent (`qa-engineer-agent`): one headless check at phone and desktop width |

## Rules

- No signal, no specialist. The normal reviewer covers the rest.
- One browser check per piece, limited to changes in look, video or sound.
- Specialists get the diff and the code too, never the builder's conclusion.
- A security, money, data or legal trigger means the full check for that area runs. It is never traded away.
