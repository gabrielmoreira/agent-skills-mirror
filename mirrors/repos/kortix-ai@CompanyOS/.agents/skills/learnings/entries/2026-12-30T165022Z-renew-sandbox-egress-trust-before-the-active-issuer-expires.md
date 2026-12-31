---
recorded: 2026-12-30T16:50:22Z
incident_date: 2026-12-30
---
# Renew sandbox egress trust before the active issuer expires

**Rule:** Publish the next sandbox CA to both client trust bundles before routing new protected CONNECTs to its leaves. Check the current issuer on each protected connection, not just on a timer; suspension can skip the overlap. If trust publication fails, stop accepting protected connections after expiry. Never bypass verification or forward them directly.

**Trigger surface:** Changes to the sandbox egress shim, its trust bundles, or runtime update and resume behavior.

**Incident:** A long-running sandbox lost verified access to a network-bound secret when the daemon's first issuer expired. Restarting a listener alone retained the expired CA.

**Enforcement:** `apps/kortix-sandbox-agent-server/src/services/egress-shim/index.test.ts` drives verified HTTPS over the real CONNECT listener from the same Python process and from a fresh Node shell. It also checks failed publication, expiry refusal, and retry.
