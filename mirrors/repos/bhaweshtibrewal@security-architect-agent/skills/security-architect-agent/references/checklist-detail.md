# Checklist detail

## SBD-01 Ownership on every object
- Put an owner or tenant column on every row and job. Check it in the handler before any read or write.
- Bind resource ids (job, file, prediction) to the caller when you create them. Refuse anyone else.
- For an object the caller does not own, answer 404 rather than 403. A 403 tells them the id exists.
- Hidden buttons and long random ids are not guards.

## SBD-02 Server-only secrets
- Only keys built to be public may reach the client: publishable payment keys, bot challenge site keys, analytics
  project keys and a database's public client key when row level security is on everywhere.
- Per-model costs and vendor routing are business secrets. Keep them in server code.

## SBD-03 Sessions
- httpOnly, Secure and SameSite cookies. Short lifetimes with refresh. Sign-out clears server state too.
- No token in a query string. No token in readable storage.

## SBD-04 Headers
- Nonce-based CSP with strict-dynamic, frame-ancestors none, HSTS with a long max-age, nosniff, a strict referrer
  policy and a permissions policy that turns off what you do not use.
- Admin and internal pages need them too. Pages that render a nonce must render per request.

## SBD-05 Denial of wallet
- Bot challenge on sign-up, sign-in and every generate action.
- Per-user and per-IP limits in a shared store, not in memory per instance.
- Check and decrement credits on the server before calling the paid provider.
- A global daily budget cap on your own account with an alert.
- Validate a client-chosen model or tier against the plan on the server.

## SBD-06 Storage
- Signed URLs that expire fast. A path per user. File names chosen by the server.

## SBD-07 Payments
- Price from a plan id on the server. Verify webhook signatures and timestamp freshness.
- Handle each event id once. Grant access only after a verified capture.

## SBD-08 Uploads
- Check real type from the bytes and the size on the server. Allow-list images, excluding svg.
- Serve with nosniff and a download disposition from a host that runs nothing.

## SBD-09 SSRF
- Never fetch a URL the client chose. Route uploads through your own storage.
- Allow-list hosts for every server fetch. Block metadata addresses, localhost and private ranges. Re-check after
  each redirect.

## SBD-10 Edge
- A bot check in front of the app host. Rate limit the API. Deny scanner user agents, probe paths and traversal.

## LAYER-ACCOUNTS Accounts, DNS and email
- Multi-factor on every provider account: hosting, database, code host, registrar, DNS, email, payments.
- Registrar lock on every domain. Auto-renew on. Renewal contact is a role address, not one person.
- Alerts on DNS changes. Review records for dangling entries that point at deleted services.
- SPF, DKIM and DMARC on every sending domain. Start DMARC at `p=none` with reports, then move to `quarantine` or
  `reject`. Domains that never send get a reject-all record.
- Least-privilege tokens: one token per service, scoped to what it needs, with an expiry. No personal tokens in CI.
- Remove access the day someone leaves. Review who has admin each quarter.

## LAYER-WATCH Watch
- Audit logs for sign-in, factor changes, admin acts, permission changes, exports and payment events. Logs are
  append-only for the app.
- Alerts on spikes of failed sign-ins, resets, 4xx on id routes (a sign of id guessing) and provider spend.
- A spend alert below the budget cap on every paid provider.
- Log retention long enough to investigate (often 90 days or more) and short enough for your privacy promises.
- No secrets or full tokens in logs. Mask personal data where the log does not need it.
- Someone reads the alerts. Name the role and the response time.
