# Certificate rollover for the sandbox secret proxy

The loopback secret proxy presents a per-sandbox certificate for protected hosts. The certificate authority lives in daemon memory for at most 12 hours. The proxy installs the next public root during the last 20 minutes of the current root's validity and switches new tunnels in the last minute. It removes the previous root after expiry. An issuer cannot go live until both client bundles are written. If installation fails, protected connects use the old issuer only while it is valid, then return a proxy error. The proxy retries without changing the proxy address or falling back to direct access.

Established requests using the previous issuer drain until it expires. A stream still open then must reconnect. After a sleep that spans the overlap, the first protected CONNECT checks validity and installs a new issuer if necessary. A client that loaded its trust file before that publication can retry on a new verified connection. Requests to unlisted hosts still tunnel their upstream TLS unchanged.

## Already-running clients

Clients that reload the bundle for a fresh TLS connection, such as a shell invocation of curl or Python using `ssl.create_default_context(cafile=...)` for each connection, can continue without refreshing the session. A new Node process reads the current `NODE_EXTRA_CA_CERTS` on startup. A running stock Node process does not; a custom process that caches a TLS context has the same limit. Reload its TLS context if it supports that, or relaunch **just that process** after the new root is published. Repeat after any later rollover it misses. Do not disable TLS checks or restart the sandbox as a certificate repair. A custom CA store or pin is not automatically changed by the proxy.

The default pi runtime runs inside Bun, not a Node child that reads the proxy environment. The managed Claude executable uses the LLM gateway, its tool MCP adapter runs in-process, and the connector MCP clients run in the API. The installed agent-browser version uses its native executable. Agent commands, terminals, custom stdio MCP servers and detached tasks can run stock Node from a shell that loads the proxy environment. Kortix does not terminate those processes to rotate their trust.

A running sandbox on an old daemon must first receive the normal **in-guest daemon binary update**. That is a supervisor process swap, not a session or VM reboot. A process that cached the old daemon's trust root still needs the same reload or relaunch. Before fleet rollout, verify the in-guest swap preserves the observed sandbox egress and a protected read on a synthetic session.

## Diagnosis

Check for `[egress-shim] CA renewal` with `outcome=prepared` and `outcome=rotated`, or `[egress-shim] CA renewal failed`. Check public certificate expiry with `openssl x509 -in /tmp/kortix/egress-ca.pem -noout -dates` (during overlap this shows the first certificate). A verified new client and a failing old client point to cached trust. A verified connection followed by `sandbox_egress_mismatch` is a separate origin-binding failure; never disable the check or clear its pin to recover.

## Sandbox secret egress limits

Authorized `/secrets/:identifier/broker` and `/secrets/:identifier/relay` requests share workspace and session budgets on each API replica. The workspace allows a burst and refill of `KORTIX_SECRET_EGRESS_REQS_PER_MIN` (default 600 per minute) and up to `KORTIX_SECRET_EGRESS_MAX_IN_FLIGHT` (default 32) concurrent upstream requests. One session can start 120 requests per minute and hold 8 upstream requests, each capped at half its workspace ceiling (rounded down). A workspace ceiling of one is shared because it cannot be divided. The relay holds a slot until the upstream body ends or closes. The capability probe does not spend either egress budget.

A refusal before forwarding returns HTTP 429 with code `session_secret_egress_limit` or `workspace_secret_egress_limit`, depending on the ceiling reached. The `Retry-After` header and `retry_after_seconds` JSON field give the same delay in seconds. The shim passes both through without retrying. An upstream 429 retains the upstream response instead. These limits are per replica, not a fleet-wide quota.

Secret-management writes, including the Claude subscription write routes, retain their separate `KORTIX_PROJECT_SECRET_WRITES_PER_HOUR` budget (default 100 per workspace per replica). Set any of these variables to a positive decimal integer or leave it unset for the default. An invalid value fails API startup validation.
