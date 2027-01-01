# Trigger table

A specialist joins the review when the diff shows one of these signals. The script uses the same table and a test keeps
the two equal.

How matching works:

- **Path signals** equal a folder name or a word of the file name (so `files` does not match `profiles.ts`). A signal
  that starts with a dot equals the file suffix (`.sql`) or starts a dot file (`.env.local`). A deleted file keeps its
  old path.
- **Route signals** equal a word in a route written inside a string (`"/admin/users"`). Links (`href`), redirects to a
  fixed page, imports and image files do not count.
- **Content signals** match whole words on changed lines. `apiKey`, `api_key` and `API_KEY` all read as "api key".
  `stripe.paymentIntents` reads as "payment intents". Lines that are only comments are skipped, code behind a closed `/* */` is read. So are everyday names
  such as `maxTokens` and `revokeObjectURL`.
- **Risky calls** are code patterns, listed below the table. Routes and risky calls are not read in text files (`.md`,
  `.rst`, `.txt`, `.adoc`) and not in lines of more than 2,000 characters. The script says how many it skipped.
- **Markup files** (`.tsx`, `.jsx`, `.vue`, `.svelte`) join the browser check only when a changed line has a look or
  layout word (class, style, grid, flex, animation and the like).

| Area | Path signals | Route signals | Content signals | Risky calls | Who reviews |
|---|---|---|---|---|---|
| security | `auth`, `login`, `session`, `sessions`, `middleware`, `security`, `headers`, `csp`, `admin`, `oauth` | `admin`, `auth`, `oauth`, `login`, `logout`, `signin`, `password`, `session`, `sessions`, `impersonate` | password, token, cookie, jwt, oauth, csrf, cors, authorize, permission | raw HTML, shell or eval call, SQL built from strings, fetch of a caller's address, redirect to a caller's address, unsafe deserialising, safety check switched off, admin check | Security Engineer Agent (`security-engineer-agent`) |
| data | `migrations`, `migration`, `.sql`, `schema`, `policies` | none | grant, revoke, row level security, create policy, alter table, drop table, drop column | none | Database Engineer Agent (`database-engineer-agent`) |
| money | `billing`, `payment`, `payments`, `checkout`, `pricing`, `credits`, `webhook`, `webhooks` | `billing`, `checkout`, `payment`, `payments`, `webhook`, `webhooks`, `subscription`, `subscriptions`, `invoice`, `invoices`, `refund`, `refunds`, `payout`, `payouts` | price, charge, refund, invoice, subscription, signature, payment intent, payment method, checkout session, payout, unit amount, razorpay, paypal, braintree, adyen, payu, mollie, chargebee, lemonsqueezy, lemon squeezy | payment provider call | Pricing Analyst Agent (`pricing-analyst-agent`) or Usage Metering Engineer Agent (`usage-metering-engineer-agent`) |
| secrets | `.env`, `secrets` | none | api_key, secret, private key, service role | none | Security Engineer Agent (`security-engineer-agent`) |
| uploads | `upload`, `uploads`, `storage`, `files` | `upload`, `uploads` | multipart, content-type, mime, signed url, signedurl | none | Security Engineer Agent (`security-engineer-agent`) |
| legal | `terms`, `privacy`, `legal`, `cookie-policy` | none | terms of service, privacy policy, consent | none | Head Of Legal Agent (`head-of-legal-agent`) (words only) |
| brand | `.svg`, `logo`, `logos`, `brand`, `tokens` | none | colour token, color token, font-family | none | Design Qa Reviewer Agent (`design-qa-reviewer-agent`) |
| browser | `.css`, `.scss`, `.less`, `.html` | none | none | none | Qa Engineer Agent (`qa-engineer-agent`): one headless check at phone and desktop width |

## Risky calls

| Name | Examples it reads |
|---|---|
| raw HTML | `innerHTML =`, `dangerouslySetInnerHTML`, `insertAdjacentHTML(`, `v-html`, `mark_safe(` |
| shell or eval call | `eval(`, `new Function(`, `execSync(`, `child_process`, `os.system(`, `shell=True` |
| SQL built from strings | a query joined with `+`, `%`, `.format(` or `${}`. Bound parameters and the `sql` tag are fine |
| fetch of a caller's address | `fetch(req.query.url)`, also when another changed line puts it in a variable first |
| redirect to a caller's address | `res.redirect(req.query.next)`, `location.href = searchParams.get("next")` |
| unsafe deserialising | `pickle.loads(`, `yaml.load(` with no safe loader, `unserialize(`, `ObjectInputStream` |
| safety check switched off | `verify=False`, `rejectUnauthorized: false`, `csrf_exempt`, row level security disabled |
| admin check | `isAdmin`, `requireAdmin`, `role === "admin"` |
| payment provider call | Stripe, Paddle or Square: an import, a key name, their domain or a call |

## Rules

- A signal decides who joins. No signal does not mean no risk: the script reads words, so it cannot see a missing check,
  a wrong owner filter or a rule that moved to another file. The reviewer reads the diff and still decides.
- One browser check per piece, limited to changes in look, video or sound.
- Specialists get the diff and the code too, never the builder's conclusion.
- A security, money, data or legal trigger means the full check for that area runs. It is never traded away.
