# Edge traps: server-to-server calls and scanners

Your site's edge (the CDN, proxy or firewall in front of it) sees every request first. These traps hide there.

## Calls from your own servers

1. **Default client agents get blocked.** Many edge bot checks refuse requests whose user agent is a language's
   default HTTP client. The request never reaches your code, so your logs show nothing. Give every server-to-server
   sender its own clear user agent, for example `acme-render-worker/1.4`.
2. **Runtimes differ on fetch options.** An option one runtime accepts (for example a redirect mode of "error") can
   throw in another. Run every server-side call once in the same runtime as production, locally or in staging, before
   a deploy.
3. **Prove a new sender from where it really runs.** Send one test request from the network the sender will
   really run on, not from a laptop. Then read the edge's firewall or security event log for that request. Only then send real work.
4. **Signed callbacks too.** A webhook or callback your own job sends back to the site passes the same edge. Test it
   the same way.

## Scanners on rotating addresses

- A rate limit that counts per IP address does nothing against a scanner spread over thousands of addresses with one
  or two requests each.
- Use one custom firewall rule instead. The rule matches when all of these hold: the host is yours,
  the user agent string equals the scanner's, no session cookie is sent and no authorization header is present. Leave out webhook, API, agent and billing paths. Action: a challenge, not a
  silent block, so a real person can pass.
- Do not turn on a blanket bot mode that also challenges API clients and AI agents you serve.
- Answer static files, `robots.txt`, health checks and API descriptions at the edge, so a scan never wakes an
  expensive backend.
- Watch the rule for a week (default; change to fit): requests matched, challenges solved and any signed-in user who
  hit it. A signed-in hit means the rule is too wide.

## Decision rules

- A sender gets a 403 that your app never logged: suspect the edge. Read its event log before changing code.
- A scanner uses many addresses: a custom rule on its fingerprint, not a lower rate limit.
- A rule would touch webhook or API paths: exclude them, or do not ship the rule.
- Every firewall change is a change card for a human to publish.

## Config reaches a running container only on restart

- A changed variable or secret reaches a running container only when it restarts. A container that is never idle
  may never recycle on its own.
- A deploy that changes only variables may wait for a scheduled restart. A new image rolls out at once.
- Every variable must also be on the container's pass-through list, or the container never sees it.
- Prove the value is live through an endpoint or a behaviour change, never from the deploy log.

## Dashboard variables can vanish

- A variable set by hand in a hosting dashboard can be dropped by the next deploy from the repo.
- Keep plain variables in the repo's deploy config and secrets in the secret store. After each deploy, check the
  live version and one value that depends on config.
